import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  hashPassword,
  verifyPassword,
  readToken,
  sessionCookie,
  signUpProblem,
  sameSite,
} from '../src/lib/readers/crypto.ts'

// No database: password hashing, the session cookie, input checks, the same-site guard and the
// "offline" answer when DATABASE_URL isn't set.
delete process.env.DATABASE_URL
delete process.env.POSTGRES_URL

test('passwords are salted scrypt hashes', async () => {
  const h = await hashPassword('island-wire-9')
  assert.match(h, /^scrypt\$/)
  assert.notEqual(h, await hashPassword('island-wire-9'))
  assert.equal(await verifyPassword('island-wire-9', h), true)
  assert.equal(await verifyPassword('island-wire-8', h), false)
})

test('the session token is read from the cookie or a Bearer header, in our format only', () => {
  const t = 'a'.repeat(43)
  assert.equal(
    readToken(new Request('http://x', { headers: { cookie: `x=1; tw-reader=${t}` } })),
    t,
  )
  assert.equal(readToken(new Request('http://x', { headers: { authorization: `Bearer ${t}` } })), t)
  assert.equal(
    readToken(new Request('http://x', { headers: { cookie: 'tw-reader=<script>' } })),
    null,
  )
  assert.match(sessionCookie(t), /HttpOnly; SameSite=Lax; Max-Age=2592000/)
  assert.match(sessionCookie(null), /Max-Age=0/)
})

test('sign-up details are checked', () => {
  assert.equal(signUpProblem({ name: 'K', email: 'k@x.co', password: 'longenough' }), 'bad_name')
  assert.equal(signUpProblem({ name: 'Kem', email: 'nope', password: 'longenough' }), 'bad_email')
  assert.equal(signUpProblem({ name: 'Kem', email: 'k@x.co', password: 'short' }), 'bad_password')
  assert.equal(signUpProblem({ name: 'Kem', email: 'k@x.co', password: 'longenough' }), null)
})

test('only this site may post', () => {
  const req = (origin) =>
    new Request('http://localhost/api/reader/auth', {
      method: 'POST',
      headers: { host: 'localhost', ...(origin ? { origin } : {}) },
    })
  assert.equal(sameSite(req('http://localhost')), true)
  assert.equal(sameSite(req('https://evil.example')), false)
  assert.equal(sameSite(req()), true)
})

test('reader routes answer 503 "offline" without a database', async () => {
  const route = await import('../src/app/(frontend)/api/reader/auth/route.ts')
  const res = await route.POST(
    new Request('http://localhost/api/reader/auth', {
      method: 'POST',
      headers: {
        host: 'localhost',
        origin: 'http://localhost',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ action: 'demo' }),
    }),
  )
  assert.equal(res.status, 503)
  assert.equal((await res.json()).error, 'offline')
  assert.deepEqual(
    await (await route.GET(new Request('http://localhost/api/reader/auth'))).json(),
    { reader: null },
  )
})
