import { get, put } from '@vercel/blob'
import { currentUserId } from '../_lib/auth.js'
import { sql } from '../_lib/db.js'
import { error, handle } from '../_lib/http.js'
import { PHOTO_ACCESS, photoPath } from '../_lib/photos.js'
import { ID_RE } from '../_lib/records.js'

// the app sends ~100–300 KB JPEGs; Vercel caps request bodies at 4.5 MB
const MAX_BYTES = 4 * 1024 * 1024

function photoId(req: Request): string | null {
  const id = decodeURIComponent(new URL(req.url).pathname.split('/').pop() ?? '')
  return ID_RE.test(id) ? id : null
}

/** Stream a photo back to its owner. */
export const GET = handle(async (req) => {
  const userId = await currentUserId(req)
  if (!userId) return error(401, 'Not signed in')
  const id = photoId(req)
  if (!id) return error(400, 'Invalid id')

  const result = await get(photoPath(userId, id), { access: PHOTO_ACCESS })
  if (!result || result.statusCode !== 200) return error(404, 'Not found')
  return new Response(result.stream, {
    headers: {
      'content-type': result.blob.contentType,
      // a photo id never gets new content; a new photo gets a new id
      'cache-control': 'private, max-age=31536000, immutable',
    },
  })
})

export const PUT = handle(async (req) => {
  const userId = await currentUserId(req)
  if (!userId) return error(401, 'Not signed in')
  const id = photoId(req)
  if (!id) return error(400, 'Invalid id')
  const type = req.headers.get('content-type') ?? ''
  if (!type.startsWith('image/')) return error(415, 'Expected an image')

  const body = await req.arrayBuffer()
  if (!body.byteLength || body.byteLength > MAX_BYTES) return error(413, 'Photo too large')

  await put(photoPath(userId, id), body, {
    access: PHOTO_ACCESS,
    contentType: type,
    addRandomSuffix: false,
    allowOverwrite: true,
  })
  await sql()`insert into photos (user_id, id) values (${userId}, ${id}) on conflict do nothing`
  return new Response(null, { status: 204 })
})
