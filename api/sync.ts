import { del } from '@vercel/blob'
import { currentUserId } from './_lib/auth.js'
import { sql } from './_lib/db.js'
import { error, handle, json, readJson } from './_lib/http.js'
import { photoPath } from './_lib/photos.js'
import { parsePush } from './_lib/records.js'

/** Everything the user has: the app replaces its copy with this, plus its own unsent changes. */
export const GET = handle(async (req) => {
  const userId = await currentUserId(req)
  if (!userId) return error(401, 'Not signed in')
  const db = sql()
  const [coffees, drips, photos] = await db.transaction([
    db`select id, updated_at as "updatedAt", data from coffees where user_id = ${userId} and not deleted`,
    db`select id, updated_at as "updatedAt", data from drips where user_id = ${userId} and not deleted`,
    db`select id from photos where user_id = ${userId}`,
  ])
  return json({
    coffees: coffees.map((r) => ({ ...r, updatedAt: Number(r.updatedAt) })),
    drips: drips.map((r) => ({ ...r, updatedAt: Number(r.updatedAt) })),
    photos: photos.map((r) => r.id as string),
  })
})

/** Apply the app's queued changes. Each record keeps whichever write is newer. */
export const POST = handle(async (req) => {
  const userId = await currentUserId(req)
  if (!userId) return error(401, 'Not signed in')
  const push = parsePush(await readJson(req))
  if (!push) return error(400, 'Invalid changes')

  const db = sql()
  await db.transaction([
    db`
      insert into coffees (user_id, id, data, updated_at, deleted)
      select ${userId}, e->>'id', e->'data', (e->>'updatedAt')::bigint, (e->>'deleted')::boolean
      from jsonb_array_elements(${JSON.stringify(push.coffees)}::jsonb) e
      on conflict (user_id, id) do update
        set data = excluded.data, updated_at = excluded.updated_at, deleted = excluded.deleted
        where coffees.updated_at < excluded.updated_at
    `,
    db`
      insert into drips (user_id, id, coffee_id, data, updated_at, deleted)
      select ${userId}, e->>'id', e->'data'->>'sessionId', e->'data',
             (e->>'updatedAt')::bigint, (e->>'deleted')::boolean
      from jsonb_array_elements(${JSON.stringify(push.drips)}::jsonb) e
      on conflict (user_id, id) do update
        set coffee_id = excluded.coffee_id, data = excluded.data,
            updated_at = excluded.updated_at, deleted = excluded.deleted
        where drips.updated_at < excluded.updated_at
    `,
    // a deleted coffee takes its brews with it, even ones another device added
    db`
      update drips d
      set deleted = true, updated_at = greatest(d.updated_at, c.updated_at)
      from coffees c
      where c.user_id = ${userId} and c.deleted
        and d.user_id = ${userId} and d.coffee_id = c.id and not d.deleted
    `,
  ])

  if (push.coffees.length) await prunePhotos(userId)
  return json({ ok: true })
})

/**
 * Remove photos no coffee uses any more. A day's grace covers a photo that was
 * uploaded just before the coffee pointing at it reaches the server.
 */
async function prunePhotos(userId: string) {
  const db = sql()
  const stale = await db`
    select p.id from photos p
    where p.user_id = ${userId} and p.created_at < now() - interval '1 day'
      and not exists (
        select 1 from coffees c
        where c.user_id = ${userId} and not c.deleted and c.data->>'photoId' = p.id
      )
  `
  if (!stale.length) return
  const ids = stale.map((r) => r.id as string)
  await del(ids.map((id) => photoPath(userId, id)))
  await db`delete from photos where user_id = ${userId} and id = any(${ids})`
}
