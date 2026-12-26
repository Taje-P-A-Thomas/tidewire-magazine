import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { sameOrigin, siteUrl, unguessablePassword } from '../src/lib/session.ts'
import {
  GOOGLE_STATE_COOKIE,
  clearGoogleStateCookie,
  finishGoogleSignIn,
  googleEnabled,
  googleRedirectUri,
  readStateCookie,
  safeEqual,
  startGoogleSignIn,
  verifyIdToken,
} from '../src/lib/google.ts'

const KEYS = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'NEXT_PUBLIC_SERVER_URL']
const saved = {}
const realFetch = globalThis.fetch
beforeEach(() => {
  for (const k of KEYS) saved[k] = process.env[k]
  process.env.GOOGLE_CLIENT_ID = 'client-123.apps.example'
  process.env.GOOGLE_CLIENT_SECRET = 'test-only'
  process.env.NEXT_PUBLIC_SERVER_URL = 'https://tidewire.example/'
})
afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k]
    else process.env[k] = saved[k]
  }
  globalThis.fetch = realFetch
})

// A throwaway RSA key standing in for Google's signing key; fetch is mocked, nothing leaves the machine.
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
const kid = 'test-key'
const jwk = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' }
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
function sign(claims, header = { alg: 'RS256', kid }) {
  const body = `${b64(header)}.${b64(claims)}`
  return `${body}.${crypto.sign('RSA-SHA256', Buffer.from(body), privateKey).toString('base64url')}`
}
const now = () => Math.floor(Date.now() / 1000)
const goodClaims = (extra = {}) => ({
  iss: 'https://accounts.google.com',
  aud: 'client-123.apps.example',
  sub: '1234567890',
  email: 'Taje@Example.com',
  email_verified: true,
  name: 'Taje',
  nonce: 'n-1',
  iat: now(),
  exp: now() + 3600,
  ...extra,
})
function mockGoogle({ idToken, tokenStatus = 200 } = {}) {
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init })
    if (String(url).includes('/certs')) {
      return new Response(JSON.stringify({ keys: [jwk] }), {
        headers: { 'cache-control': 'max-age=600' },
      })
    }
    if (String(url).includes('/token')) {
      return new Response(JSON.stringify({ id_token: idToken }), { status: tokenStatus })
    }
    throw new Error(`unexpected fetch ${url}`)
  }
  return calls
}

test('siteUrl drops trailing slashes; passwords are long and random', () => {
  assert.equal(siteUrl(), 'https://tidewire.example')
  const a = unguessablePassword()
  assert.ok(a.length >= 60)
  assert.notEqual(a, unguessablePassword())
})

test('sameOrigin blocks cross-site posts', () => {
  const req = (headers) =>
    new Request('https://tidewire.example/api/auth/demo', { method: 'POST', headers })
  assert.equal(sameOrigin(req({ origin: 'https://tidewire.example' })), true)
  assert.equal(sameOrigin(req({ origin: 'https://evil.example' })), false)
  assert.equal(sameOrigin(req({})), true)
  assert.equal(sameOrigin(req({ 'sec-fetch-site': 'cross-site' })), false)
  assert.equal(
    sameOrigin(
      req({
        origin: 'https://preview.example',
        'x-forwarded-host': 'preview.example',
        'x-forwarded-proto': 'https',
      }),
    ),
    true,
  )
})

test('Google sign-in is on only with client id, secret and site address', () => {
  assert.equal(googleEnabled(), true)
  assert.equal(googleRedirectUri(), 'https://tidewire.example/api/auth/google/callback')
  delete process.env.GOOGLE_CLIENT_SECRET
  assert.equal(googleEnabled(), false)
})

test('the consent URL uses PKCE and a short-lived, path-limited cookie', () => {
  const { url, cookie } = startGoogleSignIn()
  const u = new URL(url)
  assert.equal(u.origin + u.pathname, 'https://accounts.google.com/o/oauth2/v2/auth')
  const p = u.searchParams
  assert.equal(p.get('client_id'), 'client-123.apps.example')
  assert.equal(p.get('response_type'), 'code')
  assert.equal(p.get('scope'), 'openid email profile')
  assert.equal(p.get('code_challenge_method'), 'S256')
  const [state, nonce, verifier] = cookie.split(';')[0].split('=')[1].split('.')
  assert.equal(p.get('state'), state)
  assert.equal(p.get('nonce'), nonce)
  assert.equal(
    p.get('code_challenge'),
    crypto.createHash('sha256').update(verifier).digest('base64url'),
  )
  for (const part of ['Path=/api/auth/google', 'Max-Age=600', 'HttpOnly', 'SameSite=Lax', 'Secure'])
    assert.ok(cookie.includes(part), part)
})

test('the state cookie is read back, and cleared', () => {
  const req = new Request('https://tidewire.example/x', {
    headers: { cookie: `a=1; ${GOOGLE_STATE_COOKIE}=s.n.v; b=2` },
  })
  assert.deepEqual(readStateCookie(req), { state: 's', nonce: 'n', verifier: 'v' })
  assert.equal(
    readStateCookie(
      new Request('https://tidewire.example/x', {
        headers: { cookie: `${GOOGLE_STATE_COOKIE}=s.n` },
      }),
    ),
    null,
  )
  assert.equal(readStateCookie(new Request('https://tidewire.example/x')), null)
  assert.match(clearGoogleStateCookie(), /Max-Age=0/)
})

test('safeEqual compares strings of any length safely', () => {
  assert.equal(safeEqual('abc', 'abc'), true)
  assert.equal(safeEqual('abc', 'abd'), false)
  assert.equal(safeEqual('abc', 'abcd'), false)
})

test('a correctly signed Google ID token is accepted', async () => {
  mockGoogle()
  const claims = await verifyIdToken(sign(goodClaims()))
  assert.equal(claims.sub, '1234567890')
})

test('bad ID tokens are refused', async () => {
  mockGoogle()
  await assert.rejects(verifyIdToken('a.b'), /Malformed/)
  await assert.rejects(verifyIdToken(sign(goodClaims(), { alg: 'HS256', kid })), /algorithm/)
  await assert.rejects(
    verifyIdToken(sign(goodClaims(), { alg: 'RS256', kid: 'other' })),
    /Unknown signing key/,
  )
  await assert.rejects(verifyIdToken(sign(goodClaims({ iss: 'https://evil.example' }))), /issuer/)
  await assert.rejects(verifyIdToken(sign(goodClaims({ aud: 'someone-else' }))), /audience/)
  await assert.rejects(verifyIdToken(sign(goodClaims({ exp: now() - 3600 }))), /expired/)
  await assert.rejects(verifyIdToken(sign(goodClaims({ iat: now() + 3600 }))), /future/)
  await assert.rejects(verifyIdToken(sign(goodClaims({ email_verified: false }))), /not verified/)
  const token = sign(goodClaims())
  const [h, p] = token.split('.')
  const tampered = `${h}.${b64({ ...goodClaims(), email: 'other@example.com' })}.${token.split('.')[2]}`
  assert.notEqual(p, tampered.split('.')[1])
  await assert.rejects(verifyIdToken(tampered), /signature/)
})

test('finishing sign-in swaps the code and returns a lower-cased identity', async () => {
  const calls = mockGoogle({ idToken: sign(goodClaims()) })
  const who = await finishGoogleSignIn('code-1', 'verifier-1', 'n-1')
  assert.deepEqual(who, { email: 'taje@example.com', name: 'Taje', sub: '1234567890' })
  const tokenCall = calls.find((c) => c.url.includes('/token'))
  const body = new URLSearchParams(String(tokenCall.init.body))
  assert.equal(tokenCall.init.method, 'POST')
  assert.equal(body.get('code'), 'code-1')
  assert.equal(body.get('code_verifier'), 'verifier-1')
  assert.equal(body.get('grant_type'), 'authorization_code')
  assert.equal(body.get('redirect_uri'), 'https://tidewire.example/api/auth/google/callback')
})

test('finishing sign-in fails on a wrong nonce or a failed exchange', async () => {
  mockGoogle({ idToken: sign(goodClaims()) })
  await assert.rejects(finishGoogleSignIn('c', 'v', 'other-nonce'), /Nonce/)
  mockGoogle({ idToken: sign(goodClaims()), tokenStatus: 400 })
  await assert.rejects(finishGoogleSignIn('c', 'v', 'n-1'), /Token exchange failed/)
})
