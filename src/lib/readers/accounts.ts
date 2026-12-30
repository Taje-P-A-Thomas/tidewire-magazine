import 'server-only'
import { q } from './db'
import { hashPassword, ipHash, newToken, readToken, sha256, verifyPassword } from './crypto'

// Reader accounts: sign up, sign in, the shared demo reader, sessions and rate limits.

export type Reader = {
  id: number
  email: string
  name: string
  demo: boolean
  newsletter: boolean
  newsletter_frequency: 'weekly' | 'daily'
  newsletter_sections: string[]
}

export const DEMO_READER = { email: 'reader-demo@tidewire.example', name: 'Demo reader' }
const COLUMNS = 'id, email, name, demo, newsletter, newsletter_frequency, newsletter_sections'
const DAY_MS = 86400000

export class TooManyAttempts extends Error {}
export class EmailTaken extends Error {}

/** At most `limit` tries per network per 10 minutes in each bucket. */
export async function rateLimit(req: Request, bucket: string, limit: number) {
  const ip = ipHash(req)
  await q(`delete from $S.attempts where at < now() - interval '1 day'`)
  const { rows } = await q<{ n: number }>(
    `select count(*)::int as n from $S.attempts where bucket = $1 and ip_hash = $2 and at > now() - interval '10 minutes'`,
    [bucket, ip],
  )
  if (rows[0].n >= limit) throw new TooManyAttempts()
  await q(`insert into $S.attempts (bucket, ip_hash) values ($1, $2)`, [bucket, ip])
}

async function startSession(accountId: number, days: number) {
  const token = newToken()
  await q(`insert into $S.sessions (token_hash, account_id, expires_at) values ($1, $2, $3)`, [
    sha256(token),
    accountId,
    new Date(Date.now() + days * DAY_MS),
  ])
  return token
}

export async function signUp(name: string, emailIn: string, password: string) {
  const email = emailIn.trim().toLowerCase()
  const { rows } = await q<Reader>(
    `insert into $S.accounts (email, name, password_hash) values ($1, $2, $3)
     on conflict (email) do nothing returning ${COLUMNS}`,
    [email, name.trim(), await hashPassword(password)],
  )
  if (!rows[0]) throw new EmailTaken()
  return { reader: rows[0], token: await startSession(rows[0].id, 30), days: 30 }
}

/** Null when the email or password is wrong (one answer for both). */
export async function signIn(emailIn: string, password: string) {
  const email = emailIn.trim().toLowerCase()
  const { rows } = await q<Reader & { password_hash: string }>(
    `select ${COLUMNS}, password_hash from $S.accounts where email = $1 and not demo`,
    [email],
  )
  const ok = await verifyPassword(
    password,
    rows[0]?.password_hash ?? 'scrypt$AAAAAAAAAAAAAAAAAAAAAA$AAAA',
  )
  if (!rows[0] || !ok) return null
  const { password_hash: _hash, ...reader } = rows[0]
  return { reader, token: await startSession(reader.id, 30), days: 30 }
}

/** The shared demo reader (its password is random and never used); its saves are kept tidy. */
export async function signInDemo() {
  const { rows } = await q<Reader>(
    `insert into $S.accounts (email, name, password_hash, demo) values ($1, $2, $3, true)
     on conflict (email) do update set name = excluded.name returning ${COLUMNS}`,
    [DEMO_READER.email, DEMO_READER.name, 'none$' + newToken()],
  )
  await q(`delete from $S.sessions where expires_at < now()`)
  return { reader: rows[0], token: await startSession(rows[0].id, 1), days: 1 }
}

/** The signed-in reader for this request, or null. */
export async function currentReader(req: Request): Promise<Reader | null> {
  const token = readToken(req)
  if (!token) return null
  const { rows } = await q<Reader>(
    `select a.${COLUMNS.split(', ').join(', a.')} from $S.sessions s join $S.accounts a on a.id = s.account_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  )
  return rows[0] ?? null
}

export async function signOut(req: Request) {
  const token = readToken(req)
  if (token) await q(`delete from $S.sessions where token_hash = $1`, [sha256(token)])
}

/** Deletes the reader's account with its saves and sessions (not the demo account). */
export async function deleteAccount(reader: Reader) {
  if (reader.demo) return false
  await q(`delete from $S.accounts where id = $1`, [reader.id])
  return true
}
