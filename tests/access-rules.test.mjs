import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { allowedEditorEmails, hasRole, isDemo, isStaff } from '../src/lib/access.ts'
import { Articles } from '../src/collections/Articles.ts'
import { Users } from '../src/collections/Users.ts'
import { Categories } from '../src/collections/Categories.ts'
import { Site } from '../src/globals/Site.ts'

const demo = { id: 7, role: 'demo' }
const eic = { id: 1, role: 'editor-in-chief' }
const editor = { id: 2, role: 'editor' }
const writer = { id: 3, role: 'writer' }
const savedEmails = process.env.EDITOR_EMAILS
afterEach(() => {
  if (savedEmails === undefined) delete process.env.EDITOR_EMAILS
  else process.env.EDITOR_EMAILS = savedEmails
})

test('role helpers', () => {
  assert.equal(isDemo(demo), true)
  assert.equal(isDemo(writer), false)
  assert.equal(isDemo(null), false)
  assert.equal(isStaff(writer), true)
  assert.equal(isStaff(demo), false)
  assert.equal(isStaff(undefined), false)
  assert.equal(hasRole(editor, ['editor', 'editor-in-chief']), true)
  assert.equal(hasRole(writer, ['editor']), false)
  assert.equal(hasRole(null, ['editor']), false)
})

test('EDITOR_EMAILS is a trimmed, lower-cased, comma separated list', () => {
  process.env.EDITOR_EMAILS = ' Taje@Example.com, ,second@example.org '
  assert.deepEqual(allowedEditorEmails(), ['taje@example.com', 'second@example.org'])
  delete process.env.EDITOR_EMAILS
  assert.deepEqual(allowedEditorEmails(), [])
})

test('visitors read only published stories; demo also sees its own drafts', () => {
  const read = Articles.access.read
  assert.deepEqual(read({ req: {} }), { _status: { equals: 'published' } })
  assert.deepEqual(read({ req: { user: demo } }), {
    or: [{ _status: { equals: 'published' } }, { createdBy: { equals: 7 } }],
  })
  assert.equal(read({ req: { user: writer } }), true)
  assert.equal(Articles.access.readVersions({ req: {} }), false)
  assert.deepEqual(Articles.access.readVersions({ req: { user: demo } }), {
    'version.createdBy': { equals: 7 },
  })
})

test('the demo account can draft but never publish', async () => {
  const create = Articles.access.create
  assert.equal(create({ req: {}, data: {} }), false)
  assert.equal(create({ req: { user: demo }, data: { _status: 'draft' } }), true)
  assert.equal(create({ req: { user: demo }, data: { _status: 'published' } }), false)
  assert.equal(create({ req: { user: writer }, data: { _status: 'published' } }), true)

  const update = Articles.access.update
  assert.equal(await update({ req: {}, id: 1 }), false)
  assert.equal(await update({ req: { user: writer }, id: 1, data: { _status: 'published' } }), true)
  assert.equal(await update({ req: { user: demo }, id: 1, data: { _status: 'published' } }), false)
  assert.deepEqual(await update({ req: { user: demo }, data: {} }), {
    and: [{ createdBy: { equals: 7 } }, { _status: { not_equals: 'published' } }],
  })
})

test('the demo account may change only its own unpublished drafts', async () => {
  const docs = {
    1: { id: 1, createdBy: { id: 7 }, _status: 'draft' },
    2: { id: 2, createdBy: 9, _status: 'draft' },
    3: { id: 3, createdBy: 7, _status: 'published' },
  }
  const payload = { findByID: async ({ id }) => docs[id] ?? null }
  const update = Articles.access.update
  assert.equal(await update({ req: { user: demo, payload }, id: 1, data: {} }), true)
  assert.equal(await update({ req: { user: demo, payload }, id: 2, data: {} }), false)
  assert.equal(await update({ req: { user: demo, payload }, id: 3, data: {} }), false)
  assert.equal(await update({ req: { user: demo, payload }, id: 404, data: {} }), false)
})

test('only editors delete stories', async () => {
  const del = Articles.access.delete
  assert.equal(await del({ req: { user: editor }, id: 1 }), true)
  assert.equal(await del({ req: { user: eic }, id: 1 }), true)
  assert.equal(await del({ req: { user: writer }, id: 1 }), false)
})

test('the server refuses a demo publish and fills reading time', () => {
  const [guard, readTime] = Articles.hooks.beforeChange
  assert.throws(() => guard({ data: { _status: 'published' }, req: { user: demo, t: (k) => k } }))
  assert.deepEqual(guard({ data: { _status: 'draft' }, req: { user: demo } }), { _status: 'draft' })
  assert.deepEqual(guard({ data: { _status: 'published' }, req: { user: writer } }), {
    _status: 'published',
  })

  const words = Array.from({ length: 450 }, (_, i) => `w${i}`).join(' ')
  const content = { root: { children: [{ children: [{ text: words }] }] } }
  assert.equal(readTime({ data: { content } }).readMinutes, 3)
})

test('publish date is set on first publish; createdBy is fixed by the server', () => {
  const field = (name) => Articles.fields.find((f) => f.name === name)
  const publishedAt = field('publishedAt').hooks.beforeChange[0]
  const set = publishedAt({ value: undefined, siblingData: { _status: 'published' } })
  assert.ok(!Number.isNaN(Date.parse(set)))
  assert.equal(
    publishedAt({ value: '2026-01-01T00:00:00.000Z', siblingData: { _status: 'published' } }),
    '2026-01-01T00:00:00.000Z',
  )
  assert.equal(publishedAt({ value: undefined, siblingData: { _status: 'draft' } }), undefined)

  const createdBy = field('createdBy').hooks.beforeChange[0]
  assert.equal(createdBy({ operation: 'create', req: { user: writer } }), 3)
  assert.equal(createdBy({ operation: 'create', req: {} }), null)
  assert.equal(
    createdBy({
      operation: 'update',
      req: { user: writer },
      originalDoc: { createdBy: { id: 9 } },
    }),
    9,
  )
})

test('newsroom sign-up stays closed unless the address is allowed and no editor exists', async () => {
  const create = Users.access.create
  const payloadWith = (count) => ({ count: async () => ({ totalDocs: count }) })
  assert.equal(await create({ req: { user: eic }, data: {} }), true)
  assert.equal(await create({ req: { user: editor }, data: {} }), false)
  process.env.EDITOR_EMAILS = 'taje@example.com'
  assert.equal(
    await create({ req: { payload: payloadWith(0) }, data: { email: 'someone@else.com' } }),
    false,
  )
  assert.equal(
    await create({ req: { payload: payloadWith(0) }, data: { email: 'TAJE@example.com' } }),
    true,
  )
  assert.equal(
    await create({ req: { payload: payloadWith(1) }, data: { email: 'taje@example.com' } }),
    false,
  )
  assert.equal(await create({ req: { payload: payloadWith(0) }, data: {} }), false)
})

test('the first account becomes editor-in-chief; others are refused', () => {
  const hook = Users.hooks.beforeChange[0]
  process.env.EDITOR_EMAILS = 'taje@example.com'
  assert.deepEqual(
    hook({ data: { email: 'taje@example.com' }, operation: 'create', req: {}, context: {} }),
    {
      email: 'taje@example.com',
      role: 'editor-in-chief',
    },
  )
  assert.throws(
    () => hook({ data: { email: 'x@y.com' }, operation: 'create', req: {}, context: {} }),
    /closed/,
  )
  const trusted = { email: 'demo@tidewire.example', role: 'demo' }
  assert.equal(
    hook({ data: trusted, operation: 'create', req: {}, context: { trustedServerCreate: true } }),
    trusted,
  )
  const update = { name: 'New' }
  assert.equal(hook({ data: update, operation: 'update', req: {}, context: {} }), update)
})

test('user records: demo sees only itself and changes nothing', () => {
  assert.equal(Users.access.read({ req: {} }), false)
  assert.deepEqual(Users.access.read({ req: { user: demo } }), { id: { equals: 7 } })
  assert.equal(Users.access.update({ req: { user: demo }, id: 7 }), false)
  assert.equal(Users.access.update({ req: { user: writer }, id: 3 }), true)
  assert.equal(Users.access.update({ req: { user: writer }, id: 4 }), false)
  assert.equal(Users.access.update({ req: { user: eic }, id: 4 }), true)
  assert.equal(Users.access.delete({ req: { user: editor } }), false)
  assert.equal(Users.access.delete({ req: { user: eic } }), true)
  const role = Users.fields.find((f) => f.name === 'role')
  assert.equal(role.access.update({ req: { user: editor } }), false)
  assert.equal(role.access.update({ req: { user: eic } }), true)
})

test('sections and site settings: anyone reads, editors change', () => {
  assert.equal(Categories.access.read(), true)
  assert.equal(Categories.access.create({ req: { user: editor } }), true)
  assert.equal(Categories.access.create({ req: { user: writer } }), false)
  assert.equal(Categories.access.delete({ req: { user: editor } }), false)
  assert.equal(Categories.access.delete({ req: { user: eic } }), true)
  const color = Categories.fields.find((f) => f.name === 'color')
  assert.equal(color.validate('#0ea5e9'), true)
  assert.match(color.validate('blue'), /hex/)
  assert.equal(Site.access.read(), true)
  assert.equal(Site.access.update({ req: { user: editor } }), true)
  assert.equal(Site.access.update({ req: { user: demo } }), false)
})
