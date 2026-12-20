import Link from 'next/link'
import Cover from './Cover'
import type { ArticleFull } from '@/lib/queries'
import { timeAgo } from '@/lib/format'

export default function ArticleCard({ a, size = 'md' }: { a: ArticleFull; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <article className={`card card-${size}`} style={{ ['--accent' as string]: a.category.color }}>
      <Link href={`/articles/${a.slug}`} className="card-media" aria-hidden tabIndex={-1}>
        <Cover article={a} className="card-img" />
      </Link>
      <div className="card-body">
        <Link href={`/section/${a.category.slug}`} className="kicker">
          {a.category.name}
        </Link>
        <h3 className="card-title">
          <Link href={`/articles/${a.slug}`}>{a.title}</Link>
        </h3>
        {size !== 'sm' && <p className="card-dek">{a.dek}</p>}
        <p className="meta">
          {a.author.name} · {timeAgo(a.publishedAt)} · {a.readMinutes ?? 3} min read
        </p>
      </div>
    </article>
  )
}
