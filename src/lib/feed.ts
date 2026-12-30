// RSS 2.0 for the latest stories. Pure function, so the escaping is easy to test.

export type FeedItem = {
  title: string
  slug: string
  dek: string
  section: string
  author: string
  publishedAt: string
}

export const xml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // Characters XML 1.0 doesn't allow at all.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')

export function rss(base: string, items: FeedItem[], tagline: string) {
  const entries = items
    .map(
      (i) => `    <item>
      <title>${xml(i.title)}</title>
      <link>${xml(`${base}/articles/${i.slug}`)}</link>
      <guid isPermaLink="true">${xml(`${base}/articles/${i.slug}`)}</guid>
      <description>${xml(i.dek)}</description>
      <category>${xml(i.section)}</category>
      <dc:creator>${xml(i.author)}</dc:creator>
      <pubDate>${new Date(i.publishedAt).toUTCString()}</pubDate>
    </item>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Tidewire</title>
    <link>${xml(base)}</link>
    <atom:link href="${xml(base + '/feed.xml')}" rel="self" type="application/rss+xml" />
    <description>${xml(tagline)}</description>
    <language>en</language>
${entries}
  </channel>
</rss>
`
}
