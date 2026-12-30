import 'server-only'
import { q } from './db'
import type { Reader } from './accounts'

// The Friday Wire: newsletter sign-ups (no account needed) and each reader's preferences.
// This is a concept magazine, so nothing is ever emailed; the choices are stored and shown.

export type Frequency = 'weekly' | 'daily'
export type Prefs = { newsletter: boolean; frequency: Frequency; sections: string[] }

/** Checks preferences against the magazine's own sections; null when they don't make sense. */
export function cleanPrefs(b: Record<string, unknown>, sectionSlugs: string[]): Prefs | null {
  const frequency =
    b.frequency === 'daily'
      ? 'daily'
      : b.frequency === 'weekly' || b.frequency === undefined
        ? 'weekly'
        : null
  if (!frequency) return null
  const raw = b.sections === undefined ? [] : b.sections
  if (!Array.isArray(raw) || raw.length > 20) return null
  const sections = [...new Set(raw.filter((s): s is string => typeof s === 'string'))]
  if (sections.some((s) => !sectionSlugs.includes(s))) return null
  return { newsletter: b.newsletter !== false, frequency, sections }
}

/** Signs an address up from the form (again if it had left). */
export async function subscribe(email: string, prefs: Prefs) {
  await q(
    `insert into $S.subscribers (email, frequency, sections) values ($1, $2, $3)
     on conflict (email) do update set frequency = excluded.frequency, sections = excluded.sections,
       unsubscribed_at = null`,
    [email.trim().toLowerCase(), prefs.frequency, prefs.sections],
  )
}

/** Saves a signed-in reader's newsletter choices on their account. */
export async function setPrefs(reader: Reader, prefs: Prefs) {
  await q(
    `update $S.accounts set newsletter = $2, newsletter_frequency = $3, newsletter_sections = $4 where id = $1`,
    [reader.id, prefs.newsletter, prefs.frequency, prefs.sections],
  )
}

/** Reader numbers for the newsroom dashboard (demo account left out). */
export async function readerStats() {
  const { rows } = await q<{
    readers: number
    subscribers: number
    saves: number
    new_week: number
  }>(
    `select
       (select count(*)::int from $S.accounts where not demo) as readers,
       (select count(*)::int from $S.accounts where not demo and newsletter)
         + (select count(*)::int from $S.subscribers s where unsubscribed_at is null
              and not exists (select 1 from $S.accounts a where a.email = s.email and a.newsletter)) as subscribers,
       (select count(*)::int from $S.saves s join $S.accounts a on a.id = s.account_id and not a.demo) as saves,
       (select count(*)::int from $S.accounts where not demo and created_at > now() - interval '7 days') as new_week`,
  )
  return rows[0]
}
