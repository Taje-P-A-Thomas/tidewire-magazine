import 'server-only'
import crypto from 'crypto'
import type { Payload } from 'payload'
import { createLocalReq, getFieldsToSign, jwtSign } from 'payload'
import { addSessionToUser, generatePayloadCookie } from 'payload/shared'

/**
 * Signs a newsroom user in without a password (used by the demo button and by
 * Google sign-in, after the server has decided the person may come in).
 * Mirrors Payload's own login: a server-side session plus the usual signed
 * cookie, so the admin, REST and GraphQL all see the same user.
 * Returns the Set-Cookie header value.
 */
export async function signInAs(payload: Payload, userId: number | string): Promise<string> {
  const collectionConfig = payload.collections.users.config
  const req = await createLocalReq({}, payload)
  const user = (await payload.db.findOne({
    collection: 'users',
    req,
    where: { id: { equals: userId } },
  })) as
    (Record<string, unknown> & { id: number | string; email: string; collection?: string }) | null
  if (!user) throw new Error('User not found')
  user.collection = 'users'
  const { sid } = await addSessionToUser({ collectionConfig, payload, req, user: user as never })
  const fieldsToSign = getFieldsToSign({
    collectionConfig,
    email: user.email,
    sid,
    user: user as never,
  })
  const { token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration: collectionConfig.auth.tokenExpiration,
  })
  return generatePayloadCookie({
    collectionAuthConfig: collectionConfig.auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  }) as string
}

/** A long random password that is never stored or shown anywhere: these accounts sign in another way. */
export const unguessablePassword = () => crypto.randomBytes(48).toString('base64url')

/** Base address of the site, e.g. https://tidewire-magazine.vercel.app */
export const siteUrl = () => (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/+$/, '')

/** Rejects cross-site form posts (login CSRF): the request must come from this site. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin')
  if (!origin) return req.headers.get('sec-fetch-site') !== 'cross-site'
  const own = new Set([new URL(req.url).origin])
  if (siteUrl()) own.add(new URL(siteUrl()).origin)
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
  const proto = req.headers.get('x-forwarded-proto') || new URL(req.url).protocol.replace(':', '')
  if (host) own.add(`${proto}://${host}`)
  return own.has(origin)
}

/** Payload's admin path pieces, so redirects land on the right screen. */
export const adminRoute = (payload: Payload, path = '') => `${payload.config.routes.admin}${path}`
