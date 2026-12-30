// Reader-account tests need a real PostgreSQL and run only when TEST_DATABASE_URL is set (CI starts
// a postgres service); without it they are skipped, not failed. Each test file gets its own schema.
// Locally: createdb tidewire_test, then TEST_DATABASE_URL=postgres://postgres:pg@localhost:5432/tidewire_test npm test
import pg from 'pg'

export const url = process.env.TEST_DATABASE_URL
export const skip = url ? false : 'TEST_DATABASE_URL is not set'

export async function freshSchema(name) {
  process.env.DATABASE_URL = url
  process.env.READER_SCHEMA = name
  const c = new pg.Client({ connectionString: url })
  await c.connect()
  await c.query(`drop schema if exists ${name} cascade`)
  await c.end()
}

/** A request from this site (Origin matches Host) on a given network, optionally with a cookie. */
export function request(
  path,
  { method = 'GET', body, cookie, ip = '203.0.113.1', origin = 'http://localhost' } = {},
) {
  const headers = { 'x-forwarded-for': ip, host: 'localhost' }
  if (origin) headers.origin = origin
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (cookie) headers.cookie = cookie
  return new Request(`http://localhost${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

/** The `tw-reader=…` pair from a response's Set-Cookie, to send back. */
export const cookieFrom = (res) => (res.headers.get('set-cookie') || '').split(';')[0]
