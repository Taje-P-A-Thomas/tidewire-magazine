'use client'

import { useEffect, useState } from 'react'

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

// Bookmark a story for later. Kept in this browser only; no account needed.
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
