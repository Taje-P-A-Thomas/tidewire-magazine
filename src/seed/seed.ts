import type { Payload } from 'payload'
import { authors, articles, categories, ticker } from './data'
import { toLexical } from './lexical'

// Fill an empty database with the sample magazine. Safe to call on every
// start: it does nothing once any category exists.
export async function seedIfEmpty(payload: Payload) {
  try {
    const existing = await payload.count({ collection: 'categories', overrideAccess: true })
    if (existing.totalDocs > 0) return
  } catch (e) {
    payload.logger.warn({ msg: 'Seed check skipped', err: e })
    return
  }
  payload.logger.info('Seeding Tidewire sample content…')
  const context = { skipRevalidate: true }
  const catIds: Record<string, number | string> = {}
  for (const c of categories) {
    const doc = await payload.create({ collection: 'categories', data: c, overrideAccess: true, context })
    catIds[c.slug] = doc.id
  }
  const authorIds: Record<string, number | string> = {}
  for (const a of authors) {
    const doc = await payload.create({ collection: 'authors', data: a, overrideAccess: true, context })
    authorIds[a.slug] = doc.id
  }
  const now = Date.now()
  for (const a of articles) {
    await payload.create({
      collection: 'articles',
      overrideAccess: true,
      context,
      data: {
        title: a.title,
        slug: a.slug,
        dek: a.dek,
        category: catIds[a.category] as number,
        author: authorIds[a.author] as number,
        cover: { style: a.style },
        content: toLexical(a.body),
        tags: a.tags,
        featured: Boolean(a.featured),
        views: a.views,
        publishedAt: new Date(now - a.daysAgo * 86400000 - 3600000 * 3).toISOString(),
        _status: 'published',
      },
    })
  }
  await payload.updateGlobal({ slug: 'site', data: { ticker: ticker.map((text) => ({ text })) }, overrideAccess: true, context })
  payload.logger.info('Seed complete.')
}
