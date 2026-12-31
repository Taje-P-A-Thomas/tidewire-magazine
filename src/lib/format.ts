// The magazine's home style: British-English dates on Jamaica's clock. The browser switches to the
// reader's own language and time zone after the page loads (see components/LocalDate.tsx).
export const HOME_TAG = 'en-GB'
export const HOME_ZONE = 'America/Jamaica'

export function formatDate(
  iso?: string | null,
  tag: string = HOME_TAG,
  timeZone: string = HOME_ZONE,
) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString(tag, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  })
}

export function timeAgo(
  iso?: string | null,
  now: number = Date.now(),
  tag: string = HOME_TAG,
  timeZone: string = HOME_ZONE,
) {
  if (!iso) return ''
  const diff = now - new Date(iso).getTime()
  const h = Math.round(diff / 3600000)
  if (h < 1) return 'Just now'
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d}d ago`
  return formatDate(iso, tag, timeZone)
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

/** The masthead date line, such as "Thursday, 31 December 2026" in en-GB. */
export function formatToday(
  now: number = Date.now(),
  tag: string = HOME_TAG,
  timeZone: string = HOME_ZONE,
) {
  return new Date(now).toLocaleDateString(tag, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  })
}
