import type { Payload } from 'payload'
import { authors, articles, categories, ticker } from './data'
import { toLexical } from './lexical'
import { extra } from './extra'
import { sql } from '@payloadcms/db-postgres'
import { lexicalToPlain, readMinutesFor } from '../lib/text'

// Fill an empty database with the sample magazine. Safe to call on every
// start: it does nothing once any category exists.
export async function seedIfEmpty(payload: Payload) {
  try {
    const existing = await payload.count({ collection: 'categories', overrideAccess: true })
    if (existing.totalDocs > 0) return refreshSampleStories(payload)
  } catch (e) {
    payload.logger.warn({ msg: 'Seed check skipped', err: e })
    return
  }
  payload.logger.info('Seeding Tidewire sample content…')
  const context = { skipRevalidate: true }
  const catIds: Record<string, number | string> = {}
  for (const c of categories) {
    const doc = await payload.create({
      collection: 'categories',
      data: c,
      overrideAccess: true,
      context,
    })
    catIds[c.slug] = doc.id
  }
  const authorIds: Record<string, number | string> = {}
  for (const a of authors) {
    const doc = await payload.create({
      collection: 'authors',
      data: a,
      overrideAccess: true,
      context,
    })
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
        content: toLexical([...a.body, ...(extra[a.slug] || [])]),
        tags: a.tags,
        featured: Boolean(a.featured),
        views: a.views,
        publishedAt: new Date(now - a.daysAgo * 86400000 - 3600000 * 3).toISOString(),
        _status: 'published',
      },
    })
  }
  await payload.updateGlobal({
    slug: 'site',
    data: { ticker: ticker.map((text) => ({ text })) },
    overrideAccess: true,
    context,
  })
  payload.logger.info('Seed complete.')
}

// Second pass: give the original sample stories their full text, but only where
// nobody has edited them since they were created.
async function refreshSampleStories(payload: Payload) {
  try {
    const slugs = articles.map((a) => a.slug)
    const docs = (
      await payload.find({
        collection: 'articles',
        where: { slug: { in: slugs } },
        limit: 100,
        depth: 0,
        overrideAccess: true,
      })
    ).docs
    for (const a of articles) {
      const more = extra[a.slug]
      const doc = docs.find((d) => d.slug === a.slug)
      if (!more || !doc) continue
      const untouched =
        new Date(doc.updatedAt).getTime() - new Date(doc.createdAt).getTime() < 10 * 60 * 1000
      const words = lexicalToPlain(doc.content).split(/\s+/).filter(Boolean).length
      if (!untouched || words > 300) continue
      await payload.update({
        collection: 'articles',
        id: doc.id,
        overrideAccess: true,
        context: { skipRevalidate: true },
        data: { content: toLexical([...a.body, ...more]), _status: 'published' },
      })
      payload.logger.info(`Refreshed sample story: ${a.slug}`)
    }
    await fixReadTimes(payload)
  } catch (e) {
    payload.logger.warn({ msg: 'Sample story refresh skipped', err: e })
  }
}

// Keep every story's reading time in step with the current formula, without
// touching its edit history (a plain column update, no new version).
async function fixReadTimes(payload: Payload) {
  const all = (
    await payload.find({
      collection: 'articles',
      limit: 500,
      depth: 0,
      overrideAccess: true,
      draft: false,
    })
  ).docs
  const db = (payload.db as unknown as { drizzle: { execute: (q: unknown) => Promise<unknown> } })
    .drizzle
  for (const doc of all) {
    const want = readMinutesFor(lexicalToPlain(doc.content).split(/\s+/).filter(Boolean).length)
    if (doc.readMinutes !== want) {
      await db.execute(
        sql`update "articles" set "read_minutes" = ${want} where "id" = ${Number(doc.id)}`,
      )
    }
  }
}
