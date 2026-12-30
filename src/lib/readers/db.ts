import 'server-only'
import { Pool } from 'pg'

// Reader accounts live in their own Postgres schema ("reader"), beside Payload's tables but never
// mixed with them: Payload's migrations and schema push only manage the public schema, and the
// newsroom's users stay in Payload. Tables are created on first use with idempotent statements.

const g = globalThis as unknown as { __twReaderPool?: Pool; __twReaderReady?: Promise<void> }

/** Schema name; tests use their own. Only lowercase letters and underscores are allowed. */
export const schema = () => {
  const s = process.env.READER_SCHEMA || 'reader'
  if (!/^[a-z_]+$/.test(s)) throw new Error('Bad READER_SCHEMA')
  return s
}

export class NoDatabase extends Error {
  constructor() {
    super('DATABASE_URL is not set')
  }
}

export function pool() {
  if (!g.__twReaderPool) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
    if (!url) throw new NoDatabase()
    g.__twReaderPool = new Pool({
      connectionString: url,
      max: 2,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? undefined : { rejectUnauthorized: true },
    })
  }
  return g.__twReaderPool
}

const ddl = (s: string) => `
  create schema if not exists ${s};
  create table if not exists ${s}.accounts (
    id serial primary key,
    email text not null unique,
    name text not null,
    password_hash text not null,
    demo boolean not null default false,
    newsletter boolean not null default false,
    newsletter_frequency text not null default 'weekly' check (newsletter_frequency in ('weekly','daily')),
    newsletter_sections text[] not null default '{}',
    created_at timestamptz not null default now()
  );
  create table if not exists ${s}.sessions (
    token_hash text primary key,
    account_id int not null references ${s}.accounts(id) on delete cascade,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  );
  create table if not exists ${s}.attempts (
    id bigserial primary key,
    bucket text not null,
    ip_hash text not null,
    at timestamptz not null default now()
  );
  create index if not exists attempts_idx on ${s}.attempts (bucket, ip_hash, at);
  create table if not exists ${s}.saves (
    account_id int not null references ${s}.accounts(id) on delete cascade,
    slug text not null,
    title text not null,
    dek text not null default '',
    section text not null default '',
    color text not null default '#0ea5e9',
    saved_at timestamptz not null default now(),
    primary key (account_id, slug)
  );
  create index if not exists saves_slug_idx on ${s}.saves (slug);
  -- Newsletter sign-ups from the form (no account needed). Nothing is ever sent: this is a demo.
  create table if not exists ${s}.subscribers (
    email text primary key,
    frequency text not null default 'weekly' check (frequency in ('weekly','daily')),
    sections text[] not null default '{}',
    created_at timestamptz not null default now(),
    unsubscribed_at timestamptz
  );
`

/** Creates the reader tables once per server instance (retried on the next call if it fails). */
export function ready() {
  if (!g.__twReaderReady) {
    const s = schema()
    g.__twReaderReady = (async () => {
      const c = await pool().connect()
      try {
        await c.query('BEGIN')
        await c.query(`select pg_advisory_xact_lock(hashtext($1))`, ['tidewire-readers:' + s])
        await c.query(ddl(s))
        await c.query('COMMIT')
      } catch (e) {
        await c.query('ROLLBACK').catch(() => {})
        throw e
      } finally {
        c.release()
      }
    })().catch((e) => {
      g.__twReaderReady = undefined
      throw e
    })
  }
  return g.__twReaderReady
}

/** Runs a parameterised query in the reader schema (`$S` in the SQL stands for the schema). */
export async function q<T = Record<string, unknown>>(sql: string, args: unknown[] = []) {
  await ready()
  const { rows, rowCount } = await pool().query(sql.replaceAll('$S', schema()), args)
  return { rows: rows as T[], count: rowCount ?? 0 }
}
