import { test } from 'node:test'
import assert from 'node:assert/strict'
import { articles, authors, categories, ticker } from '../src/seed/data.ts'
import { extra } from '../src/seed/extra.ts'
import { slugify } from '../src/lib/fields.ts'

test('sample sections and writers have unique, clean slugs and hex colours', () => {
  for (const list of [categories, authors]) {
    const slugs = list.map((x) => x.slug)
    assert.equal(new Set(slugs).size, slugs.length)
    for (const s of slugs) assert.equal(slugify(s), s)
  }
  for (const c of categories) assert.match(c.color, /^#[0-9a-f]{6}$/i)
  for (const a of authors) assert.match(a.tone, /^#[0-9a-f]{6}$/i)
})

test('every sample story points at a real section and writer', () => {
  const cats = new Set(categories.map((c) => c.slug))
  const writers = new Set(authors.map((a) => a.slug))
  const slugs = articles.map((a) => a.slug)
  assert.equal(new Set(slugs).size, slugs.length, 'story slugs are unique')
  for (const a of articles) {
    assert.ok(cats.has(a.category), `${a.slug} section ${a.category}`)
    assert.ok(writers.has(a.author), `${a.slug} writer ${a.author}`)
    assert.equal(slugify(a.slug), a.slug)
    assert.ok(a.dek.length <= 240, `${a.slug} standfirst fits the 240 limit`)
    assert.ok(['tide', 'circuit', 'sun', 'bloom'].includes(a.style))
    assert.ok(a.body.length > 0)
  }
  assert.ok(
    articles.some((a) => a.featured),
    'there is a lead story',
  )
})

test('extra story text only extends stories that exist', () => {
  const slugs = new Set(articles.map((a) => a.slug))
  for (const [slug, lines] of Object.entries(extra)) {
    assert.ok(slugs.has(slug), slug)
    assert.ok(lines.every((l) => typeof l === 'string' && l.length > 0))
  }
  assert.ok(Array.isArray(ticker) && ticker.length > 0)
})
