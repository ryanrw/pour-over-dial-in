import { clearedCookie } from '../_lib/auth.js'

export const POST = (req: Request) =>
  new Response(null, { status: 204, headers: { 'set-cookie': clearedCookie(req) } })
