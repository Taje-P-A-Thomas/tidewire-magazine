import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rss, xml } from '../src/lib/feed.ts'

test('RSS text is escaped and stray control characters are dropped', () => {
  assert.equal(xml(`Rum & "reggae" <live>\u0007`), 'Rum &amp; &quot;reggae&quot; &lt;live&gt;')
})

test('the feed lists each story with its link, section, writer and date', () => {
  const out = rss(
    'https://tidewire.example',
    [
      {
        title: 'Reefs & robots',
        slug: 'reefs-robots',
        dek: 'A dek',
        section: 'Climate',
        author: 'Ana Ruiz',
        publishedAt: '2026-12-01T12:00:00.000Z',
      },
    ],
    'Caribbean tech',
  )
  assert.match(out, /^<\?xml version="1.0"/)
  assert.match(out, /<title>Reefs &amp; robots<\/title>/)
  assert.match(out, /<link>https:\/\/tidewire.example\/articles\/reefs-robots<\/link>/)
  assert.match(out, /<dc:creator>Ana Ruiz<\/dc:creator>/)
  assert.match(out, /<pubDate>Tue, 01 Dec 2026 12:00:00 GMT<\/pubDate>/)
})
