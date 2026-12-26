import { notFound } from 'next/navigation'
import { getArticles, payload } from '@/lib/queries'
import ArticleCard from '@/components/ArticleCard'
import { initials } from '@/lib/format'

export const revalidate = 300

export default async function WriterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = await payload()
  const author = (
    await p.find({ collection: 'authors', where: { slug: { equals: slug } }, limit: 1 })
  ).docs[0]
  if (!author) notFound()
  const { docs } = await getArticles({ where: { author: { equals: author.id } }, limit: 30 })
  return (
    <div className="wrap">
      <header className="page-head writer-head">
        <span
          className="avatar avatar-xl"
          style={{ ['--tone' as string]: author.tone || '#0ea5e9' }}
        >
          {initials(author.name)}
        </span>
        <div>
          <p className="kicker">{author.role}</p>
          <h1>{author.name}</h1>
          <p className="muted">
            {author.location} · {docs.length} {docs.length === 1 ? 'story' : 'stories'}
          </p>
          <p>{author.bio}</p>
        </div>
      </header>
      <h2 className="sr-only">{`Stories by ${author.name}`}</h2>
      <div className="grid-3">
        {docs.map((a) => (
          <ArticleCard key={a.id} a={a} />
        ))}
      </div>
    </div>
  )
}
