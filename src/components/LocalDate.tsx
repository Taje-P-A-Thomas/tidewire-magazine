'use client'

import { useState, useSyncExternalStore } from 'react'
import { formatDate, timeAgo } from '@/lib/format'

const noop = () => () => {}

// A publish date. The server's text (home style) shows first, so the page hydrates cleanly; then
// the date switches to the reader's own language and time zone, and "3h ago" is worked out fresh.
export default function LocalDate({
  iso,
  initial,
  ago = false,
}: {
  iso?: string | null
  initial: string
  ago?: boolean
}) {
  const inBrowser = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  const [now] = useState(() => Date.now())
  if (!iso) return null
  let text = initial
  if (inBrowser) {
    const tag = navigator.language || 'en-GB'
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    text = ago ? timeAgo(iso, now, tag, zone) : formatDate(iso, tag, zone)
  }
  return <time dateTime={iso}>{text}</time>
}
