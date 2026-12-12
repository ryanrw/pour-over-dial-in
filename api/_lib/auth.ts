import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose'

const COOKIE = 'sid'
const SESSION_DAYS = 90
const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))

function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set`)
  return value
}

const secret = () => new TextEncoder().encode(env('SESSION_SECRET'))

export interface GoogleProfile {
  sub: string
  email: string
  name: string
  picture: string
}

/** Check the ID token that Google Identity Services hands the browser. */
export async function verifyGoogleToken(token: string): Promise<GoogleProfile | null> {
  try {
    const { payload } = await jwtVerify(token, googleKeys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: env('GOOGLE_CLIENT_ID'),
    })
    if (!payload.sub || typeof payload.email !== 'string' || payload.email_verified !== true) return null
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === 'string' ? payload.name : '',
      picture: typeof payload.picture === 'string' ? payload.picture : '',
    }
  } catch {
    return null
  }
}

function cookieAttrs(req: Request, maxAge: number) {
  const secure = new URL(req.url).protocol === 'https:' ? '; Secure' : ''
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`
}

export async function sessionCookie(req: Request, userId: string): Promise<string> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret())
  return `${COOKIE}=${token}; ${cookieAttrs(req, SESSION_DAYS * 86400)}`
}

export const clearedCookie = (req: Request) => `${COOKIE}=; ${cookieAttrs(req, 0)}`

/** The signed-in user's id, or null. */
export async function currentUserId(req: Request): Promise<string | null> {
  const cookies = req.headers.get('cookie') ?? ''
  const token = cookies
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1)
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] })
    return payload.sub ?? null
  } catch {
    return null
  }
}
