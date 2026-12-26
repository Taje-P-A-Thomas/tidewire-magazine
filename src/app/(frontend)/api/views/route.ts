import { sql } from '@payloadcms/db-postgres'
import { payload } from '@/lib/queries'

// Bumps an article's read counter (used for "Most read"). One call per browser session.
export async function POST(req: Request) {
  let slug = ''
  try {
    slug = String((await req.json()).slug || '')
  } catch {}
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return Response.json({ ok: false }, { status: 400 })
  const p = await payload()
  const doc = (
    await p.find({
      collection: 'articles',
      where: { slug: { equals: slug }, _status: { equals: 'published' } },
      limit: 1,
      depth: 0,
    })
  ).docs[0]
  if (!doc) return Response.json({ ok: false }, { status: 404 })
  const db = (p.db as unknown as { drizzle: { execute: (q: unknown) => Promise<unknown> } }).drizzle
  await db.execute(
    sql`update "articles" set "views" = coalesce("views", 0) + 1 where "id" = ${Number(doc.id)}`,
  )
  return Response.json({ ok: true })
}
