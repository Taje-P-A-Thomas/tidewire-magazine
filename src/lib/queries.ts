import 'server-only'
import { getPayload } from 'payload'
import config from '@payload-config'
import { draftMode } from 'next/headers'
import { cache } from 'react'
import type { Article, Author, Category } from '@/payload-types'

export const payload = cache(async () => getPayload({ config }))

export type ArticleFull = Omit<Article, 'category' | 'author'> & { category: Category; author: Author }

const isFull = (a: Article): a is ArticleFull => typeof a.category === 'object' && typeof a.author === 'object'

export const getCategories = cache(async () => {
  const p = await payload()
  const res = await p.find({ collection: 'categories', sort: 'order', limit: 50, depth: 0 })
  return res.docs
})

export const getSite = cache(async () => {
  const p = await payload()
  return p.findGlobal({ slug: 'site', depth: 0 })
})

export async function getArticles(opts: { where?: Record<string, unknown>; limit?: number; sort?: string; page?: number } = {}) {
  const p = await payload()
  const res = await p.find({
    collection: 'articles',
    where: { _status: { equals: 'published' }, ...(opts.where || {}) } as never,
    sort: opts.sort || '-publishedAt',
    limit: opts.limit || 12,
    page: opts.page || 1,
    depth: 1,
    overrideAccess: false,
  })
  return { ...res, docs: res.docs.filter(isFull) }
}

export async function getArticle(slug: string) {
  const { isEnabled: draft } = await draftMode()
  const p = await payload()
  const res = await p.find({
    collection: 'articles',
    where: { slug: { equals: slug } },
    draft,
    overrideAccess: draft,
    limit: 1,
    depth: 1,
  })
  const doc = res.docs[0]
  return doc && isFull(doc) ? doc : null
}

// Search titles, standfirsts, tags and the story text itself. Every word of the
// query has to appear somewhere in the story (any order, any case), like
// Payload's own `like`. The story text is read straight from the Lexical JSON
// (only its `text` leaves, never the JSON keys) in one indexed-size query.
export async function searchArticles(q: string, limit = 30) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8)
  if (!words.length) return []
  const p = await payload()
  const { sql } = await import('@payloadcms/db-postgres')
  const esc = (w: string) => `%${w.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
  const perWord = words.map(
    (w) => sql`(
      a.title ILIKE ${esc(w)} OR a.dek ILIKE ${esc(w)}
      OR jsonb_path_query_array(a.content, 'strict $.**.text')::text ILIKE ${esc(w)}
      OR EXISTS (SELECT 1 FROM articles_texts t WHERE t.parent_id = a.id AND t.path = 'tags' AND t.text ILIKE ${esc(w)})
    )`,
  )
  const db = (p.db as unknown as { drizzle: { execute: (q: unknown) => Promise<{ rows: { id: number }[] }> } }).drizzle
  const { rows } = await db.execute(
    sql`SELECT a.id FROM articles a WHERE a._status = 'published' AND ${sql.join(perWord, sql` AND `)} ORDER BY a.published_at DESC NULLS LAST LIMIT ${limit}`,
  )
  if (!rows.length) return []
  const ids = rows.map((r) => Number(r.id))
  const res = await getArticles({ where: { id: { in: ids } }, limit })
  return res.docs
}
