import type { Metadata } from 'next'
import { searchArticles } from '@/lib/queries'
import { lexicalToPlain } from '@/lib/text'
import ArticleCard from '@/components/ArticleCard'

export const metadata: Metadata = { title: 'Search' }

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const q = ((await searchParams).q || '').trim().slice(0, 80)
  const results = q ? await searchArticles(q) : []
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  return (
    <div className="wrap">
      <header className="page-head">
        <h1>Search</h1>
        <form className="search-form" action="/search">
          <label htmlFor="q" className="sr-only">
            Search stories
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Try “solar”, “music” or “fintech”"
            autoFocus
          />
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
          <ArticleCard
            key={a.id}
            a={a}
            snippet={snippetFor(lexicalToPlain(a.content), words, `${a.title} ${a.dek}`)}
            words={words}
          />
        ))}
      </div>
    </div>
  )
}

// When the match is only in the story text, show the sentence it came from.
function snippetFor(body: string, words: string[], shown: string) {
  const seen = shown.toLowerCase()
  const word = words.find((w) => !seen.includes(w))
  if (!word) return undefined
  const at = body.toLowerCase().indexOf(word)
  if (at < 0) return undefined
  const start = Math.max(0, body.lastIndexOf(' ', Math.max(0, at - 70)))
  const end = Math.min(
    body.length,
    body.indexOf(' ', at + word.length + 90) > 0
      ? body.indexOf(' ', at + word.length + 90)
      : body.length,
  )
  return `${start > 0 ? '…' : ''}${body.slice(start, end).trim()}${end < body.length ? '…' : ''}`
}
