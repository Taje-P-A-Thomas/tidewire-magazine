import 'server-only'
import { NoDatabase } from './db'
import { currentReader, EmailTaken, TooManyAttempts, type Reader } from './accounts'
import { sameSite } from './crypto'

// Shared answers for the reader routes: JSON `{ error: code }`, 503 "offline" with no database,
// 429 for too many tries, 401 signed out, 403 for a cross-site request.

export const json = (body: unknown, status = 200, cookie?: string) => {
  const headers = new Headers({ 'cache-control': 'no-store' })
  if (cookie) headers.append('set-cookie', cookie)
  return Response.json(body, { status, headers })
}
export const fail = (error: string, status = 400) => json({ error }, status)

export class HttpError extends Error {
  readonly status: number
  readonly code: string
  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
  }
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json()
    if (b && typeof b === 'object' && !Array.isArray(b)) return b as Record<string, unknown>
  } catch {}
  throw new HttpError(400, 'bad_json')
}

const offline = (e: unknown) =>
  e instanceof NoDatabase ||
  (e instanceof Error && /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|terminated|Connection/i.test(e.message))

/** Runs a route; changes (anything but GET) must come from this site's own pages. */
export async function handle(req: Request, fn: () => Promise<Response>): Promise<Response> {
  if (req.method !== 'GET' && !sameSite(req)) return fail('cross_site', 403)
  try {
    return await fn()
  } catch (e) {
    if (e instanceof HttpError) return fail(e.code, e.status)
    if (e instanceof TooManyAttempts) return fail('too_many', 429)
    if (e instanceof EmailTaken) return fail('email_taken', 409)
    if (offline(e)) return fail('offline', 503)
    console.error('Reader request failed:', e instanceof Error ? e.message : 'unknown error')
    return fail('server', 500)
  }
}

export async function requireReader(req: Request): Promise<Reader> {
  const reader = await currentReader(req)
  if (!reader) throw new HttpError(401, 'signed_out')
  return reader
}
