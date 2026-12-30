import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'

// Password hashing and session tokens for reader accounts (plain Node crypto, no database).

const PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const scrypt = (password: string, salt: Buffer, keylen: number) =>
  new Promise<Buffer>((resolve, reject) =>
    scryptCb(password, salt, keylen, PARAMS, (err, key) => (err ? reject(err) : resolve(key))),
  )

/** "scrypt$<salt>$<hash>" with a fresh 16-byte salt per password. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await scrypt(password, salt, 32)
  return `scrypt$${salt.toString('base64url')}$${key.toString('base64url')}`
}

/** Constant-time check of a password against a stored hash. */
export async function verifyPassword(password: string, stored: string) {
  const [kind, salt, hash] = stored.split('$')
  if (kind !== 'scrypt' || !salt || !hash) return false
  const want = Buffer.from(hash, 'base64url')
  const got = await scrypt(password, Buffer.from(salt, 'base64url'), want.length)
  return got.length === want.length && timingSafeEqual(got, want)
}

export const newToken = () => randomBytes(32).toString('base64url')
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')

export const COOKIE = 'tw-reader'

/** The session token from the `tw-reader` cookie, or an `Authorization: Bearer` header. */
export function readToken(req: Request) {
  const auth = /^Bearer ([A-Za-z0-9_-]{40,60})$/.exec(req.headers.get('authorization') || '')
  if (auth) return auth[1]
  const cookie = (req.headers.get('cookie') || '')
    .split(';')
    .map((p) => p.trim())
    .find((p) => p.startsWith(COOKIE + '='))
  const value = cookie?.slice(COOKIE.length + 1) ?? ''
  return /^[A-Za-z0-9_-]{40,60}$/.test(value) ? value : null
}

/** Set-Cookie for a reader session (httpOnly, so page scripts never see the token). */
export function sessionCookie(token: string | null, maxAgeDays = 30) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  return token
    ? `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeDays * 86400}${secure}`
    : `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
}

/** The visitor's network, hashed so no address is stored. */
export function ipHash(req: Request) {
  const ip =
    (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    'local'
  return sha256('tidewire:' + ip).slice(0, 32)
}

export const validEmail = (e: unknown): e is string =>
  typeof e === 'string' && e.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim())

/** Sign-up checks; a reason code for the form, or null. */
export function signUpProblem(b: Record<string, unknown>) {
  if (typeof b.name !== 'string' || b.name.trim().length < 2 || b.name.length > 60)
    return 'bad_name'
  if (!validEmail(b.email)) return 'bad_email'
  if (typeof b.password !== 'string' || b.password.length < 8 || b.password.length > 200)
    return 'bad_password'
  return null
}

/** A cross-site form or script can't use the reader's cookie: the request must come from this site. */
export function sameSite(req: Request) {
  const origin = req.headers.get('origin')
  if (!origin) return req.headers.get('sec-fetch-site') !== 'cross-site'
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
  try {
    return new URL(origin).host === (host || new URL(req.url).host)
  } catch {
    return false
  }
}
