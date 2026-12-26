import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getArticles, getCategories } from '@/lib/queries'
import ArticleCard from '@/components/ArticleCard'

export const revalidate = 300

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug! }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const c = (await getCategories()).find((x) => x.slug === slug)
  return { title: c?.name || 'Section', description: c?.description || undefined }
}

export default async function SectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const c = (await getCategories()).find((x) => x.slug === slug)
  if (!c) notFound()
  const { docs } = await getArticles({ where: { category: { equals: c.id } }, limit: 30 })
  const [first, ...rest] = docs
  return (
    <div className="wrap" style={{ ['--accent' as string]: c.color }}>
      <header className="page-head">
        <p className="kicker">Section</p>
        <h1>{c.name}</h1>
        <p className="muted">{c.description}</p>
      </header>
      <h2 className="sr-only">{`Latest in ${c.name}`}</h2>
      {first ? (
        <>
          <div className="section-lead">
            <ArticleCard a={first} size="lg" />
          </div>
          <div className="grid-3">
            {rest.map((a) => (
              <ArticleCard key={a.id} a={a} />
            ))}
          </div>
        </>
      ) : (
        <p className="empty">No stories in this section yet.</p>
      )}
    </div>
  )
}
