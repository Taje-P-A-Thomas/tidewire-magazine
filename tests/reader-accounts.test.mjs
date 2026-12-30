import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { cookieFrom, freshSchema, request, skip } from './support/database.mjs'

// Reader accounts, synced saves and newsletter choices against a real PostgreSQL.
let route, accounts, saves, news, db
const stories = {
  'reef-sensors': {
    slug: 'reef-sensors',
    title: 'Reef sensors',
    dek: 'Dek',
    section: 'Climate',
    color: '#0f766e',
  },
  'dancehall-ai': {
    slug: 'dancehall-ai',
    title: 'Dancehall AI',
    dek: 'Dek 2',
    section: 'Culture',
    color: '#be185d',
  },
}
const lookup = async (slug) => stories[slug] ?? null

before(async () => {
  if (skip) return
  await freshSchema('reader_tests')
  route = await import('../src/app/(frontend)/api/reader/auth/route.ts')
  accounts = await import('../src/lib/readers/accounts.ts')
  saves = await import('../src/lib/readers/saves.ts')
  news = await import('../src/lib/readers/newsletter.ts')
  db = await import('../src/lib/readers/db.ts')
})
after(async () => {
  if (!skip) await db.pool().end()
})

const post = (body, opts = {}) =>
  route.POST(request('/api/reader/auth', { method: 'POST', body, ...opts }))

test('sign up sets an httpOnly session cookie; only its hash is stored', { skip }, async () => {
  const res = await post({
    action: 'signup',
    name: 'Kemar Reid',
    email: 'Kemar@Example.com',
    password: 'island-wire-9',
  })
  assert.equal(res.status, 201)
  const set = res.headers.get('set-cookie')
  assert.match(set, /^tw-reader=[A-Za-z0-9_-]{43}; Path=\/; HttpOnly; SameSite=Lax/)
  const body = await res.json()
  assert.equal(body.reader.email, 'kemar@example.com')
  assert.equal(body.token, undefined)
  const token = cookieFrom(res).split('=')[1]
  const { rows } = await db.pool().query('select token_hash from reader_tests.sessions')
  assert.ok(rows.every((r) => r.token_hash !== token))

  const me = await (
    await route.GET(request('/api/reader/auth', { cookie: cookieFrom(res) }))
  ).json()
  assert.equal(me.reader.name, 'Kemar Reid')
  const out = await post({ action: 'signout' }, { cookie: cookieFrom(res) })
  assert.match(out.headers.get('set-cookie'), /Max-Age=0/)
  assert.equal(
    (await (await route.GET(request('/api/reader/auth', { cookie: cookieFrom(res) }))).json())
      .reader,
    null,
  )
})

test(
  'wrong passwords, duplicate emails, bad input and cross-site posts are refused',
  { skip },
  async () => {
    assert.equal(
      (await post({ action: 'signin', email: 'kemar@example.com', password: 'nope-nope' })).status,
      401,
    )
    assert.equal(
      (await post({ action: 'signin', email: 'KEMAR@example.com', password: 'island-wire-9' }))
        .status,
      200,
    )
    const dup = await post(
      { action: 'signup', name: 'K', email: 'kemar@example.com', password: 'another-1' },
      { ip: '203.0.113.5' },
    )
    assert.equal((await dup.json()).error, 'bad_name')
    const dup2 = await post(
      { action: 'signup', name: 'Kem', email: 'kemar@example.com', password: 'another-1' },
      { ip: '203.0.113.5' },
    )
    assert.equal(dup2.status, 409)
    const cross = await post({ action: 'demo' }, { origin: 'https://evil.example' })
    assert.equal(cross.status, 403)
  },
)

test('sign-in is limited to 10 tries per network per 10 minutes', { skip }, async () => {
  const once = () =>
    post({ action: 'signin', email: 'x@example.com', password: 'wrong-pass' }, { ip: '192.0.2.10' })
  for (let i = 0; i < 10; i++) assert.equal((await once()).status, 401)
  assert.equal((await once()).status, 429)
})

test(
  'saves sync to the account, only for real stories, and stay private to it',
  { skip },
  async () => {
    const a = (await accounts.signUp('Reader A', 'a@example.com', 'password-a')).reader
    const b = (await accounts.signUp('Reader B', 'b@example.com', 'password-b')).reader
    assert.equal(await saves.addSave(a, 'reef-sensors', lookup), true)
    assert.equal(await saves.addSave(a, 'not-a-story', lookup), false)
    // Bringing a browser list over keeps when it was saved and skips unknown stories.
    const at = Date.now() - 3600_000
    assert.equal(
      await saves.mergeSaves(
        a,
        [{ slug: 'dancehall-ai', savedAt: at }, { slug: 'gone' }, { slug: '../x' }],
        lookup,
      ),
      1,
    )
    const listA = await saves.listSaves(a.id)
    assert.deepEqual(
      listA.map((s) => s.slug),
      ['reef-sensors', 'dancehall-ai'],
    )
    assert.equal(listA[1].savedAt, at)
    assert.deepEqual(await saves.listSaves(b.id), [])
    await saves.removeSave(b, 'reef-sensors')
    assert.equal((await saves.listSaves(a.id)).length, 2)
    await saves.removeSave(a, 'reef-sensors')
    assert.equal((await saves.listSaves(a.id)).length, 1)
    assert.deepEqual(
      (await saves.mostSaved()).map((s) => s.slug),
      ['dancehall-ai'],
    )
  },
)

test('the demo reader keeps 20 saves and can\u2019t be deleted', { skip }, async () => {
  const res = await post({ action: 'demo' }, { ip: '198.51.100.3' })
  const { reader } = await res.json()
  assert.equal(reader.demo, true)
  const many = Object.fromEntries(
    Array.from({ length: 25 }, (_, i) => [
      `s-${i}`,
      { slug: `s-${i}`, title: `S${i}`, dek: '', section: '', color: '#000' },
    ]),
  )
  for (const slug of Object.keys(many)) await saves.addSave(reader, slug, async (s) => many[s])
  assert.equal((await saves.listSaves(reader.id)).length, 20)
  assert.equal(await accounts.deleteAccount(reader), false)
  assert.equal(await accounts.signIn(accounts.DEMO_READER.email, 'anything'), null)
})

test('newsletter choices are checked against real sections and saved', { skip }, async () => {
  const sections = ['climate', 'culture']
  assert.equal(news.cleanPrefs({ sections: ['sport'] }, sections), null)
  assert.equal(news.cleanPrefs({ frequency: 'hourly' }, sections), null)
  const prefs = news.cleanPrefs({ frequency: 'daily', sections: ['climate', 'climate'] }, sections)
  assert.deepEqual(prefs, { newsletter: true, frequency: 'daily', sections: ['climate'] })
  const r = (await accounts.signUp('News Fan', 'news@example.com', 'password-n')).reader
  await news.setPrefs(r, prefs)
  await news.subscribe('Walkin@Example.com', {
    newsletter: true,
    frequency: 'weekly',
    sections: [],
  })
  await news.subscribe('walkin@example.com', {
    newsletter: true,
    frequency: 'daily',
    sections: ['culture'],
  })
  const stats = await news.readerStats()
  assert.equal(stats.subscribers, 2)
  assert.ok(stats.readers >= 4)
  const { rows } = await db
    .pool()
    .query('select newsletter_frequency from reader_tests.accounts where id = $1', [r.id])
  assert.equal(rows[0].newsletter_frequency, 'daily')
})
