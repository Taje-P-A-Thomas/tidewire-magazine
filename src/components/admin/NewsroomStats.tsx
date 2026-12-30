import type { Payload } from 'payload'
import { mostSaved } from '@/lib/readers/saves'
import { readerStats } from '@/lib/readers/newsletter'

// Numbers for the newsroom, under the dashboard's collection cards: stories, reads, readers and
// newsletter sign-ups, the most-read and most-saved stories. Server-rendered; reader numbers leave
// out the shared demo account.
export default async function NewsroomStats({ payload }: { payload: Payload }) {
  const [published, drafts, top] = await Promise.all([
    payload.count({ collection: 'articles', where: { _status: { equals: 'published' } } }),
    payload.count({ collection: 'articles', where: { _status: { not_equals: 'published' } } }),
    payload.find({
      collection: 'articles',
      where: { _status: { equals: 'published' } },
      sort: '-views',
      limit: 200,
      depth: 0,
      select: { title: true, slug: true, views: true },
    }),
  ])
  const views = top.docs.reduce((s, d) => s + (Number(d.views) || 0), 0)
  let readers: Awaited<ReturnType<typeof readerStats>> | null = null
  let saved: Awaited<ReturnType<typeof mostSaved>> = []
  try {
    ;[readers, saved] = await Promise.all([readerStats(), mostSaved(5)])
  } catch {
    readers = null
  }
  const tiles: [string, string][] = [
    ['Published stories', String(published.totalDocs)],
    ['Drafts', String(drafts.totalDocs)],
    ['Reads', views.toLocaleString('en-US')],
    ['Reader accounts', readers ? String(readers.readers) : '—'],
    ['Newsletter sign-ups', readers ? String(readers.subscribers) : '—'],
    ['Saved for later', readers ? String(readers.saves) : '—'],
  ]
  return (
    <section className="tw-stats" aria-labelledby="tw-stats-h">
      <h2 id="tw-stats-h">Newsroom at a glance</h2>
      <ul className="tw-stats-tiles">
        {tiles.map(([label, value]) => (
          <li key={label}>
            <span className="tw-stats-value">{value}</span>
            <span className="tw-stats-label">{label}</span>
          </li>
        ))}
      </ul>
      {readers && readers.new_week > 0 && (
        <p className="tw-stats-note">{readers.new_week} new reader accounts this week.</p>
      )}
      <div className="tw-stats-lists">
        <div>
          <h3>Most read</h3>
          <ol>
            {top.docs.slice(0, 5).map((d) => (
              <li key={d.id}>
                <a href={`/articles/${d.slug}`}>{d.title}</a>{' '}
                <span>{Number(d.views) || 0} reads</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3>Most saved by readers</h3>
          {saved.length ? (
            <ol>
              {saved.map((s) => (
                <li key={s.slug}>
                  <a href={`/articles/${s.slug}`}>{s.title}</a> <span>{s.saves} saves</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="tw-stats-note">
              {readers ? 'No saves yet.' : 'Reader numbers are offline right now.'}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
