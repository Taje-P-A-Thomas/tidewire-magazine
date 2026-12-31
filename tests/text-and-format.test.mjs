import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lexicalToPlain, readMinutesFor } from '../src/lib/text.ts'
import { formatDate, formatToday, initials, timeAgo } from '../src/lib/format.ts'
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

test('dates can follow the reader’s language and time zone', () => {
  // 03:30 UTC on 2 March is still 1 March in Jamaica and in Los Angeles, but 2 March in Paris.
  const iso = '2027-03-02T03:30:00.000Z'
  assert.equal(formatDate(iso), '1 Mar 2027')
  assert.equal(formatDate(iso, 'en-US', 'America/Los_Angeles'), 'Mar 1, 2027')
  assert.equal(formatDate(iso, 'fr-FR', 'Europe/Paris'), '2 mars 2027')
  const now = Date.parse('2027-03-20T12:00:00.000Z')
  assert.equal(timeAgo(iso, now, 'fr-FR', 'Europe/Paris'), '2 mars 2027')
  assert.equal(timeAgo('2027-03-20T09:00:00.000Z', now), '3h ago')
})

test('formatToday writes the masthead date in the given language and time zone', () => {
  // 03:00 UTC on 1 January is still 31 December in Kingston, and already 1 January in London.
  const t = Date.parse('2027-01-01T03:00:00Z')
  // Whether en-GB puts a comma after the weekday depends on the ICU version.
  assert.match(formatToday(t), /^Thursday,? 31 December 2026$/)
  assert.match(formatToday(t, 'en-GB', 'Europe/London'), /^Friday,? 1 January 2027$/)
  assert.equal(formatToday(t, 'en-US', 'America/New_York'), 'Thursday, December 31, 2026')
})
