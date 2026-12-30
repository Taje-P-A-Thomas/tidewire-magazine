'use client'

import { useEffect, useState } from 'react'
import { readerApi } from '@/lib/readerClient'

export type SavedStory = {
  slug: string
  title: string
  dek: string
  section: string
  color: string
  savedAt: number
}

const KEY = 'tw-saved'
export const readSaved = (): SavedStory[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}
export const writeSaved = (list: SavedStory[]) => {
  localStorage.setItem(KEY, JSON.stringify(list))
  window.dispatchEvent(new Event('tw-saved'))
}

/** Signed in, the account's list (on the server) replaces this browser's copy. */
export async function syncSavedFromAccount() {
  try {
    const local = readSaved()
    // First sign-in on this browser: bring the stories saved here over to the account.
    const res = local.length
      ? await readerApi<{ saves: SavedStory[] }>('/api/reader/saves', {
          body: { merge: local.map((s) => ({ slug: s.slug, savedAt: s.savedAt })) },
        })
      : await readerApi<{ saves: SavedStory[] }>('/api/reader/saves')
    writeSaved(res.saves)
    localStorage.setItem(KEY + '-synced', '1')
    return true
  } catch {
    return false
  }
}

/** Signed out: forget the account's list on this browser. */
export function clearSavedAfterSignOut() {
  if (localStorage.getItem(KEY + '-synced')) {
    localStorage.removeItem(KEY + '-synced')
    writeSaved([])
  }
}

const synced = () => {
  try {
    return localStorage.getItem(KEY + '-synced') === '1'
  } catch {
    return false
  }
}

// Bookmark a story for later. Kept in this browser, and on the reader's account when signed in
// (so the list follows them to any device). If the account can't be reached it stays here.
export default function SaveButton({
  story,
  compact,
}: {
  story: Omit<SavedStory, 'savedAt'>
  compact?: boolean
}) {
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    const sync = () => setSaved(readSaved().some((s) => s.slug === story.slug))
    sync()
    window.addEventListener('tw-saved', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('tw-saved', sync)
      window.removeEventListener('storage', sync)
    }
  }, [story.slug])

  const toggle = () => {
    const list = readSaved()
    writeSaved(
      saved
        ? list.filter((s) => s.slug !== story.slug)
        : [{ ...story, savedAt: Date.now() }, ...list],
    )
    if (synced()) {
      const call = saved
        ? readerApi(`/api/reader/saves?slug=${encodeURIComponent(story.slug)}`, {
            method: 'DELETE',
          })
        : readerApi('/api/reader/saves', { body: { slug: story.slug } })
      call.catch(() => {})
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={
        saved ? `Remove “${story.title}” from saved stories` : `Save “${story.title}” for later`
      }
      className={
        compact
          ? `save-icon ${saved ? 'is-saved' : ''}`
          : `pill pill-ghost ${saved ? 'is-saved' : ''}`
      }
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill={saved ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
      {!compact && (saved ? 'Saved' : 'Save')}
    </button>
  )
}
