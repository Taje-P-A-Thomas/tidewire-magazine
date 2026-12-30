import 'server-only'
import { q } from './db'
import type { Reader } from './accounts'

// "Save for later" kept on the reader's account, so the list follows them to any device.
// The story details come from the CMS on the server (never from the browser).

export type SavedStory = {
  slug: string
  title: string
  dek: string
  section: string
  color: string
  savedAt: number
}
export type StoryInfo = Omit<SavedStory, 'savedAt'>

/** Looks a published story up by slug; null when there is none. */
export type StoryLookup = (slug: string) => Promise<StoryInfo | null>

export const validSlug = (s: unknown): s is string =>
  typeof s === 'string' && /^[a-z0-9-]{1,80}$/.test(s)

/** How many saves an account keeps (the shared demo reader keeps fewer). */
export const saveLimit = (reader: Reader) => (reader.demo ? 20 : 200)

export async function listSaves(readerId: number) {
  const { rows } = await q<SavedStory & { saved_at: Date }>(
    `select slug, title, dek, section, color, saved_at from $S.saves where account_id = $1
      order by saved_at desc limit 200`,
    [readerId],
  )
  return rows.map(({ saved_at, ...s }) => ({ ...s, savedAt: new Date(saved_at).getTime() }))
}

async function insert(reader: Reader, s: StoryInfo, savedAt?: number) {
  await q(
    `insert into $S.saves (account_id, slug, title, dek, section, color, saved_at)
     values ($1, $2, $3, $4, $5, $6, coalesce($7, now()))
     on conflict (account_id, slug) do update set title = excluded.title, dek = excluded.dek,
       section = excluded.section, color = excluded.color`,
    [reader.id, s.slug, s.title, s.dek, s.section, s.color, savedAt ? new Date(savedAt) : null],
  )
}

async function trim(reader: Reader) {
  await q(
    `delete from $S.saves where account_id = $1 and slug in (
       select slug from $S.saves where account_id = $1 order by saved_at desc offset $2)`,
    [reader.id, saveLimit(reader)],
  )
}

/** Saves one story. False when the slug isn't a published story. */
export async function addSave(reader: Reader, slug: string, lookup: StoryLookup) {
  const story = await lookup(slug)
  if (!story) return false
  await insert(reader, story)
  await trim(reader)
  return true
}

export async function removeSave(reader: Reader, slug: string) {
  await q(`delete from $S.saves where account_id = $1 and slug = $2`, [reader.id, slug])
}

/**
 * Brings a reading list kept in this browser onto the account after signing in (up to 50 stories,
 * keeping when each was saved). Stories that are no longer published are skipped.
 */
export async function mergeSaves(
  reader: Reader,
  items: { slug: unknown; savedAt?: unknown }[],
  lookup: StoryLookup,
) {
  let added = 0
  for (const item of items.slice(0, 50)) {
    if (!validSlug(item.slug)) continue
    const story = await lookup(item.slug)
    if (!story) continue
    const at = Number(item.savedAt)
    await insert(reader, story, Number.isFinite(at) && at > 0 && at <= Date.now() ? at : undefined)
    added++
  }
  await trim(reader)
  return added
}

/** The most-saved stories across all real readers, for the newsroom dashboard. */
export async function mostSaved(limit = 5) {
  const { rows } = await q<{ slug: string; title: string; saves: number }>(
    `select s.slug, max(s.title) as title, count(*)::int as saves from $S.saves s
       join $S.accounts a on a.id = s.account_id and not a.demo
      group by s.slug order by saves desc, s.slug limit $1`,
    [limit],
  )
  return rows
}
