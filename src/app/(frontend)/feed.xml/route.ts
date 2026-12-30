import { getArticles, getSite } from '@/lib/queries'
import { rss } from '@/lib/feed'

export const revalidate = 300

const base = () =>
  (process.env.NEXT_PUBLIC_SERVER_URL || 'https://tidewire-magazine.vercel.app').replace(/\/+$/, '')

/** The 20 newest published stories as RSS, refreshed every 5 minutes. */
export async function GET() {
  const [{ docs }, site] = await Promise.all([getArticles({ limit: 20 }), getSite()])
  const body = rss(
    base(),
    docs.map((a) => ({
      title: a.title,
      slug: a.slug as string,
      dek: a.dek,
      section: a.category.name,
      author: a.author.name,
      publishedAt: (a.publishedAt as string | null | undefined) ?? a.createdAt,
    })),
    site.tagline || 'Caribbean tech & culture',
  )
  return new Response(body, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } })
}
