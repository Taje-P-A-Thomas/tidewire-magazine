import Link from 'next/link'
import { notFound } from 'next/navigation'
import { draftMode } from 'next/headers'
import type { Metadata } from 'next'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getArticle, getArticles } from '@/lib/queries'
import Cover from '@/components/Cover'
import ArticleCard from '@/components/ArticleCard'
import ReadingProgress from '@/components/ReadingProgress'
import ShareBar from '@/components/ShareBar'
import LivePreview from '@/components/LivePreview'
import SaveButton from '@/components/SaveButton'
import ListenButton from '@/components/ListenButton'
import { formatDate, initials } from '@/lib/format'
import LocalDate from '@/components/LocalDate'

export const revalidate = 300

export async function generateStaticParams() {
  const { docs } = await getArticles({ limit: 50 })
  return docs.map((a) => ({ slug: a.slug! }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const a = await getArticle((await params).slug)
  return a
    ? {
        title: a.title,
        description: a.dek,
        openGraph: {
          title: a.title,
          description: a.dek ?? undefined,
          type: 'article',
          images: ['/og.jpg'],
        },
      }
    : { title: 'Not found' }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [a, draft] = await Promise.all([getArticle(slug), draftMode()])
  if (!a) notFound()
  const related = (
    await getArticles({
      where: { category: { equals: a.category.id }, id: { not_equals: a.id } },
      limit: 3,
    })
  ).docs

  return (
    <article className="story" style={{ ['--accent' as string]: a.category.color }}>
      {draft.isEnabled && <LivePreview serverURL={process.env.NEXT_PUBLIC_SERVER_URL || ''} />}
      <ReadingProgress slug={a.slug!} />
      <header className="story-head wrap-narrow">
        <Link href={`/section/${a.category.slug}`} className="kicker">
          {a.category.name}
        </Link>
        <h1>{a.title}</h1>
        <p className="story-dek">{a.dek}</p>
        <div className="byline">
          <span className="avatar" style={{ ['--tone' as string]: a.author.tone || '#0ea5e9' }}>
            {initials(a.author.name)}
          </span>
          <div>
            <Link href={`/writers/${a.author.slug}`} className="byline-name">
              {a.author.name}
            </Link>
            <p className="meta">
              <LocalDate iso={a.publishedAt} initial={formatDate(a.publishedAt)} /> ·{' '}
              {a.readMinutes} min read
              {a._status === 'draft' ? ' · Draft' : ''}
            </p>
          </div>
          <div className="story-actions">
            <ListenButton />
            <SaveButton
              story={{
                slug: a.slug!,
                title: a.title,
                dek: a.dek,
                section: a.category.name,
                color: a.category.color,
              }}
            />
            <ShareBar title={a.title} />
          </div>
        </div>
      </header>
      <div className="story-cover wrap">
        <Cover article={a} className="story-img" priority />
      </div>
      <div className="article-body wrap-narrow">
        <RichText data={a.content} />
        {a.tags && a.tags.length > 0 && (
          <ul className="tags">
            {a.tags.map((t) => (
              <li key={t}>
                <Link href={`/search?q=${encodeURIComponent(t)}`}>#{t}</Link>
              </li>
            ))}
          </ul>
        )}
        <aside className="author-card">
          <span
            className="avatar avatar-lg"
            style={{ ['--tone' as string]: a.author.tone || '#0ea5e9' }}
          >
            {initials(a.author.name)}
          </span>
          <div>
            <p className="byline-name">{a.author.name}</p>
            <p className="meta">
              {a.author.role}
              {a.author.location ? ` · ${a.author.location}` : ''}
            </p>
            <p>{a.author.bio}</p>
          </div>
        </aside>
      </div>
      {related.length > 0 && (
        <section className="wrap block">
          <div className="block-head">
            <h2>More in {a.category.name}</h2>
          </div>
          <div className="grid-3">
            {related.map((r) => (
              <ArticleCard key={r.id} a={r} />
            ))}
          </div>
        </section>
      )}
    </article>
  )
}
