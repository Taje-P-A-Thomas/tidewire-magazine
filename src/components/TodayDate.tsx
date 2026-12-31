'use client'

import { useSyncExternalStore } from 'react'
import { formatToday } from '@/lib/format'

// Checks the date once a minute, so a page left open past midnight moves on to the new day.
function everyMinute(onChange: () => void) {
  const id = setInterval(onChange, 60_000)
  return () => clearInterval(id)
}

function todayHere() {
  return formatToday(
    Date.now(),
    navigator.language || 'en-GB',
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  )
}

// Today's date for the header, worked out in the reader's browser in their own language and time
// zone. Pages are cached, so a date written on the server would show the day the page was built.
// The server HTML holds an empty <time> (no stale date, nothing to mismatch); it fills in on hydration.
export default function TodayDate() {
  const text = useSyncExternalStore(everyMinute, todayHere, () => '')
  return <time className="today">{text}</time>
}
