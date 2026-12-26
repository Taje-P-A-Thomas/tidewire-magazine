import 'server-only'
import crypto from 'crypto'
import { siteUrl } from './session'

// "Sign in with Google" for the newsroom: a small OAuth 2.0 / OpenID Connect
// authorization-code flow with PKCE, using plain fetch and Node's crypto.
// It is switched on only when GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and
// NEXT_PUBLIC_SERVER_URL are all set.

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com'])

export const GOOGLE_STATE_COOKIE = 'tw-google-oauth'
const STATE_MAX_AGE = 600 // seconds

export const googleEnabled = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && siteUrl())

export const googleRedirectUri = () => `${siteUrl()}/api/auth/google/callback`

const b64url = (buf: Buffer) => buf.toString('base64url')
const random = () => b64url(crypto.randomBytes(32))

/** Builds the Google consent URL and the short-lived cookie that remembers state, nonce and PKCE verifier. */
export function startGoogleSignIn() {
  const state = random()
  const nonce = random()
  const verifier = random()
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest())
  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    redirect_uri: googleRedirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString()
  const secure = siteUrl().startsWith('https://')
  const cookie = [
    `${GOOGLE_STATE_COOKIE}=${[state, nonce, verifier].join('.')}`,
    'Path=/api/auth/google',
    `Max-Age=${STATE_MAX_AGE}`,
    'HttpOnly',
    'SameSite=Lax',
    secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ')
  return { url: url.toString(), cookie }
}

export const clearGoogleStateCookie = () =>
  `${GOOGLE_STATE_COOKIE}=; Path=/api/auth/google; Max-Age=0; HttpOnly; SameSite=Lax`

export function readStateCookie(req: Request) {
  const raw = (req.headers.get('cookie') || '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${GOOGLE_STATE_COOKIE}=`))
  const [state, nonce, verifier] = (raw?.slice(GOOGLE_STATE_COOKIE.length + 1) || '').split('.')
  return state && nonce && verifier ? { state, nonce, verifier } : null
}

export const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

export type GoogleIdentity = { email: string; name?: string; sub: string }

/** Swaps the authorization code for tokens and returns the verified identity from the ID token. */
export async function finishGoogleSignIn(
  code: string,
  verifier: string,
  nonce: string,
): Promise<GoogleIdentity> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: process.env.GOOGLE_CLIENT_ID || '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
      redirect_uri: googleRedirectUri(),
      grant_type: 'authorization_code',
    }),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Token exchange failed (${res.status})`)
  const { id_token: idToken } = (await res.json()) as { id_token?: string }
  if (!idToken) throw new Error('No ID token returned')
  const claims = await verifyIdToken(idToken)
  if (claims.nonce !== nonce) throw new Error('Nonce mismatch')
  return {
    email: String(claims.email).toLowerCase(),
    name: typeof claims.name === 'string' ? claims.name : undefined,
    sub: String(claims.sub),
  }
}

type Jwk = crypto.JsonWebKey & { kid?: string }
let certCache: { keys: Jwk[]; until: number } | null = null

async function googleKeys(force = false): Promise<Jwk[]> {
  if (!force && certCache && certCache.until > Date.now()) return certCache.keys
  const res = await fetch(CERTS_URL, { cache: 'no-store' })
  if (!res.ok) throw new Error('Could not load Google signing keys')
  const { keys } = (await res.json()) as { keys: Jwk[] }
  const maxAge = Number(/max-age=(\d+)/.exec(res.headers.get('cache-control') || '')?.[1] || 3600)
  certCache = { keys, until: Date.now() + Math.min(maxAge, 86400) * 1000 }
  return keys
}

/** Checks the ID token's RS256 signature against Google's published keys, then iss, aud, exp and email_verified. */
export async function verifyIdToken(idToken: string): Promise<Record<string, unknown>> {
  const parts = idToken.split('.')
  if (parts.length !== 3) throw new Error('Malformed ID token')
  const [h, p, s] = parts
  const header = JSON.parse(Buffer.from(h, 'base64url').toString('utf8')) as {
    alg?: string
    kid?: string
  }
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Unexpected token algorithm')
  let jwk = (await googleKeys()).find((k) => k.kid === header.kid)
  if (!jwk) jwk = (await googleKeys(true)).find((k) => k.kid === header.kid)
  if (!jwk) throw new Error('Unknown signing key')
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' })
  const ok = crypto.verify('RSA-SHA256', Buffer.from(`${h}.${p}`), key, Buffer.from(s, 'base64url'))
  if (!ok) throw new Error('Bad token signature')
  const claims = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')) as Record<string, unknown>
  const now = Math.floor(Date.now() / 1000)
  const aud = claims.aud
  if (!ISSUERS.has(String(claims.iss))) throw new Error('Wrong issuer')
  if (!(
    aud === process.env.GOOGLE_CLIENT_ID ||
    (Array.isArray(aud) && aud.includes(process.env.GOOGLE_CLIENT_ID))
  ))
    throw new Error('Wrong audience')
  if (typeof claims.exp !== 'number' || claims.exp < now - 60) throw new Error('Token expired')
  if (typeof claims.iat === 'number' && claims.iat > now + 300)
    throw new Error('Token issued in the future')
  if (claims.email_verified !== true && claims.email_verified !== 'true')
    throw new Error('Email not verified')
  if (typeof claims.email !== 'string' || !claims.email) throw new Error('No email on the account')
  return claims
}
