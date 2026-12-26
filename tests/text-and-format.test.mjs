import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lexicalToPlain, readMinutesFor } from '../src/lib/text.ts'
import { formatDate, initials, timeAgo } from '../src/lib/format.ts'
import { toLexical } from '../src/seed/lexical.ts'

test('lexicalToPlain reads only text leaves and tidies spaces', () => {
  const doc = toLexical(['## A heading', 'First **bold** line.', '> A quote'])
  assert.equal(lexicalToPlain(doc), 'A heading First bold line. A quote')
  assert.equal(lexicalToPlain(undefined), '')
  assert.equal(lexicalToPlain({}), '')
  assert.equal(lexicalToPlain({ root: { children: [] } }), '')
})

test('toLexical makes headings, quotes, paragraphs and bold spans', () => {
  const { root } = toLexical(['## Title', '> Said', 'Plain **strong** end'])
  assert.deepEqual(
    root.children.map((c) => c.type),
    ['heading', 'quote', 'paragraph'],
  )
  assert.equal(root.children[0].tag, 'h2')
  const para = root.children[2].children
  assert.deepEqual(
    para.map((t) => [t.text, t.format]),
    [
      ['Plain ', 0],
      ['strong', 1],
      [' end', 0],
    ],
  )
})

test('reading time is words / 200, rounded up, at least one minute', () => {
  assert.equal(readMinutesFor(0), 1)
  assert.equal(readMinutesFor(1), 1)
  assert.equal(readMinutesFor(200), 1)
  assert.equal(readMinutesFor(201), 2)
  assert.equal(readMinutesFor(1000), 5)
})

test('dates show in Jamaica time, day month year', () => {
  assert.equal(formatDate('2026-12-20T12:00:00Z'), '20 Dec 2026')
  // 03:00 UTC on the 21st is still the 20th in Kingston (UTC-5).
  assert.equal(formatDate('2026-12-21T03:00:00Z'), '20 Dec 2026')
  assert.equal(formatDate(null), '')
  assert.equal(formatDate(undefined), '')
})

test('timeAgo counts hours, then days, then shows the date', (t) => {
  const now = Date.parse('2026-12-26T12:00:00Z')
  t.mock.method(Date, 'now', () => now)
  const ago = (ms) => new Date(now - ms).toISOString()
  const H = 3600000
  assert.equal(timeAgo(ago(10 * 60000)), 'Just now')
  assert.equal(timeAgo(ago(3 * H)), '3h ago')
  assert.equal(timeAgo(ago(23 * H)), '23h ago')
  assert.equal(timeAgo(ago(48 * H)), '2d ago')
  assert.equal(timeAgo(ago(10 * 24 * H)), '16 Dec 2026')
  assert.equal(timeAgo(''), '')
})

test('initials take the first letters of the first two names', () => {
  assert.equal(initials('Anya Coleridge'), 'AC')
  assert.equal(initials('odette faure smith'), 'OF')
  assert.equal(initials('Kwame'), 'K')
})
