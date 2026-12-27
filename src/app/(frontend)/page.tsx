import Link from 'next/link'
import { getArticles, getCategories, getSite } from '@/lib/queries'
import ArticleCard from '@/components/ArticleCard'
import Cover from '@/components/Cover'
import Newsletter from '@/components/Newsletter'
import { timeAgo } from '@/lib/format'
import LocalDate from '@/components/LocalDate'

export const revalidate = 300

export default async function Home() {
  const [{ docs: latest }, featuredRes, popularRes, categories, site] = await Promise.all([
    getArticles({ limit: 13 }),
    getArticles({ where: { featured: { equals: true } }, limit: 1 }),
    getArticles({ sort: '-views', limit: 5 }),
    getCategories(),
    getSite(),
  ])
  const lead = featuredRes.docs[0] || latest[0]
  if (!lead) return <p className="wrap empty">No stories yet. Publish one in the Newsroom.</p>
  const rest = latest.filter((a) => a.id !== lead.id)
  const side = rest.slice(0, 3)
  const grid = rest.slice(3, 9)

  const bySection = await Promise.all(
    categories.slice(0, 3).map(async (c) => ({
      c,
      docs: (await getArticles({ where: { category: { equals: c.id } }, limit: 3 })).docs,
    })),
  )

  return (
    <div className="wrap">
      <section className="lead-grid">
        <article className="lead" style={{ ['--accent' as string]: lead.category.color }}>
          <Link href={`/articles/${lead.slug}`} className="lead-media" tabIndex={-1} aria-hidden>
            <Cover article={lead} className="lead-img" priority />
          </Link>
          <div className="lead-body">
            <Link href={`/section/${lead.category.slug}`} className="kicker">
              {lead.category.name}
            </Link>
            <h1 className="lead-title">
              <Link href={`/articles/${lead.slug}`}>{lead.title}</Link>
            </h1>
            <p className="lead-dek">{lead.dek}</p>
            <p className="meta">
              By {lead.author.name} ·{' '}
              <LocalDate iso={lead.publishedAt} initial={timeAgo(lead.publishedAt)} ago /> ·{' '}
              {lead.readMinutes} min read
            </p>
          </div>
        </article>
        <aside className="side-stack" aria-labelledby="more-top">
          <h2 id="more-top" className="sr-only">
            More top stories
          </h2>
          {side.map((a) => (
            <ArticleCard key={a.id} a={a} size="sm" />
          ))}
        </aside>
      </section>

      <section className="block">
        <div className="block-head">
          <h2>Latest</h2>
        </div>
        <div className="grid-3">
          {grid.map((a) => (
            <ArticleCard key={a.id} a={a} />
          ))}
        </div>
      </section>

      <section className="block two-col">
        <div>
          {bySection.map(({ c, docs }) => (
            <div key={c.id} className="section-strip" style={{ ['--accent' as string]: c.color }}>
              <div className="block-head">
                <h2>{c.name}</h2>
                <Link href={`/section/${c.slug}`} className="more">
                  All {c.name.toLowerCase()} →
                </Link>
              </div>
              <div className="grid-3 compact">
                {docs.map((a) => (
                  <ArticleCard key={a.id} a={a} size="sm" />
                ))}
              </div>
            </div>
          ))}
        </div>
        <aside className="popular" aria-label="Most read">
          <h2>Most read</h2>
          <ol>
            {popularRes.docs.map((a, i) => (
              <li key={a.id}>
                <span className="rank">{i + 1}</span>
                <div>
                  <Link href={`/articles/${a.slug}`}>{a.title}</Link>
                  <p className="meta">{(a.views ?? 0).toLocaleString()} reads</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </section>

      <Newsletter pitch={site.newsletterPitch || ''} />
    </div>
  )
}
