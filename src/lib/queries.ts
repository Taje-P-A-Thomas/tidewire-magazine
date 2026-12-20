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
