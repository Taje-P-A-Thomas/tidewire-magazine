import type { MetadataRoute } from 'next'
import { getArticles, getCategories } from '@/lib/queries'

export const revalidate = 3600

const base = () =>
  (process.env.NEXT_PUBLIC_SERVER_URL || 'https://tidewire-magazine.vercel.app').replace(/\/+$/, '')

/** Home, every section and every published story (up to 500). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ docs }, categories] = await Promise.all([getArticles({ limit: 500 }), getCategories()])
  return [
    { url: base(), changeFrequency: 'hourly', priority: 1 },
    ...categories.map((c) => ({
      url: `${base()}/section/${c.slug}`,
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    ...docs.map((a) => ({
      url: `${base()}/articles/${a.slug}`,
      lastModified: a.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
}
