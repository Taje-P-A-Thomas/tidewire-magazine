import type { Metadata } from 'next'
import { getArticles } from '@/lib/queries'
import ArticleCard from '@/components/ArticleCard'

export const metadata: Metadata = { title: 'Search' }

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q || '').trim().slice(0, 80)
  const results = q
    ? (
        await getArticles({
          where: { or: [{ title: { like: q } }, { dek: { like: q } }, { tags: { like: q } }] },
          limit: 30,
        })
      ).docs
    : []
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Search</h1>
        <form className="search-form" action="/search">
          <label htmlFor="q" className="sr-only">
            Search stories
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Try “solar”, “music” or “fintech”" autoFocus />
          <button type="submit">Search</button>
        </form>
        {q && (
          <p className="muted">
            {results.length} {results.length === 1 ? 'result' : 'results'} for “{q}”
          </p>
        )}
      </header>
      <h2 className="sr-only">Results</h2>
      <div className="grid-3">
        {results.map((a) => (
          <ArticleCard key={a.id} a={a} />
        ))}
      </div>
    </div>
  )
}
