import { sessionCookie, verifyGoogleToken } from '../_lib/auth.js'
import { sql } from '../_lib/db.js'
import { error, handle, json, readJson } from '../_lib/http.js'

/** Exchange a Google ID token for our own session cookie. */
export const POST = handle(async (req) => {
  const body = (await readJson(req)) as { credential?: unknown } | undefined
  if (typeof body?.credential !== 'string') return error(400, 'Missing credential')

  const profile = await verifyGoogleToken(body.credential)
  if (!profile) return error(401, 'Invalid Google sign-in')

  const [user] = await sql()`
    insert into users (id, google_sub, email, name, picture)
    values (${crypto.randomUUID()}, ${profile.sub}, ${profile.email}, ${profile.name}, ${profile.picture})
    on conflict (google_sub) do update
      set email = excluded.email, name = excluded.name, picture = excluded.picture
    returning id, email, name, picture
  `
  return json(user, { headers: { 'set-cookie': await sessionCookie(req, user.id) } })
})
