import Link from 'next/link'
import Cover from './Cover'
import type { ArticleFull } from '@/lib/queries'
import { timeAgo } from '@/lib/format'
import LocalDate from './LocalDate'
import SaveButton from './SaveButton'

export default function ArticleCard({
  a,
  size = 'md',
  snippet,
  words = [],
}: {
  a: ArticleFull
  size?: 'sm' | 'md' | 'lg'
  snippet?: string
  words?: string[]
}) {
  return (
    <article className={`card card-${size}`} style={{ ['--accent' as string]: a.category.color }}>
      <Link href={`/articles/${a.slug}`} className="card-media" aria-hidden tabIndex={-1}>
        <Cover article={a} className="card-img" />
      </Link>
      <div className="card-body">
        <div className="card-top">
          <Link href={`/section/${a.category.slug}`} className="kicker">
            {a.category.name}
          </Link>
          <SaveButton
            compact
            story={{
              slug: a.slug!,
              title: a.title,
              dek: a.dek,
              section: a.category.name,
              color: a.category.color,
            }}
          />
        </div>
        <h3 className="card-title">
          <Link href={`/articles/${a.slug}`}>{a.title}</Link>
        </h3>
        {size !== 'sm' && <p className="card-dek">{a.dek}</p>}
        {snippet && (
          <p className="card-snippet">
            <span className="sr-only">Matched in the story: </span>
            {highlight(snippet, words)}
          </p>
        )}
        <p className="meta">
          {a.author.name} · <LocalDate iso={a.publishedAt} initial={timeAgo(a.publishedAt)} ago /> ·{' '}
          {a.readMinutes ?? 3} min read
        </p>
      </div>
    </article>
  )
}

function highlight(text: string, words: string[]) {
  const parts = words.filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!parts.length) return text
  const re = new RegExp(`(${parts.join('|')})`, 'gi')
  return text.split(re).map((piece, i) => (i % 2 ? <mark key={i}>{piece}</mark> : piece))
}
