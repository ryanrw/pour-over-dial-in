import { currentUserId } from '../_lib/auth.js'
import { sql } from '../_lib/db.js'
import { error, handle, json } from '../_lib/http.js'

export const GET = handle(async (req) => {
  const userId = await currentUserId(req)
  if (!userId) return error(401, 'Not signed in')
  const [user] = await sql()`select id, email, name, picture from users where id = ${userId}`
  return user ? json(user) : error(401, 'Not signed in')
})
