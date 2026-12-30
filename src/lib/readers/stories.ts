import 'server-only'
import { payload } from '@/lib/queries'
import type { StoryInfo } from './saves'

/** A published story's card details from the CMS (title, standfirst, section and its colour). */
export async function lookupStory(slug: string): Promise<StoryInfo | null> {
  const p = await payload()
  const doc = (
    await p.find({
      collection: 'articles',
      where: { slug: { equals: slug }, _status: { equals: 'published' } },
      limit: 1,
      depth: 1,
      overrideAccess: false,
    })
  ).docs[0]
  if (!doc) return null
  const cat = typeof doc.category === 'object' && doc.category ? doc.category : null
  return {
    slug: doc.slug as string,
    title: doc.title,
    dek: (doc.dek as string | null | undefined) ?? '',
    section: cat?.name ?? '',
    color: (cat?.color as string | undefined) ?? '#0ea5e9',
  }
}

/** The magazine's section slugs, for checking newsletter choices. */
export async function sectionSlugs() {
  const p = await payload()
  const res = await p.find({ collection: 'categories', limit: 50, depth: 0 })
  return res.docs.map((c) => c.slug as string)
}
