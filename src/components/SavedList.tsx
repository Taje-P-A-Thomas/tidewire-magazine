'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { readerApi } from '@/lib/readerClient'
import { readSaved, writeSaved, type SavedStory } from './SaveButton'

export default function SavedList() {
  const [list, setList] = useState<SavedStory[] | null>(null)
  useEffect(() => {
    const sync = () => setList(readSaved())
    sync()
    window.addEventListener('tw-saved', sync)
    return () => window.removeEventListener('tw-saved', sync)
  }, [])

  if (!list) return null
  if (!list.length)
    return (
      <p className="empty">
        Nothing saved yet. Tap the bookmark on any story to keep it here.{' '}
        <Link href="/" className="more">
          Browse top stories →
        </Link>
      </p>
    )
  return (
    <ul className="saved-list">
      {list.map((s) => (
        <li key={s.slug} style={{ ['--accent' as string]: s.color }}>
          <div>
            <p className="kicker">{s.section}</p>
            <Link href={`/articles/${s.slug}`} className="saved-title">
              {s.title}
            </Link>
            <p className="muted">{s.dek}</p>
          </div>
          <button
            className="pill pill-ghost"
            aria-label={`Remove “${s.title}”`}
            onClick={() => {
              writeSaved(readSaved().filter((x) => x.slug !== s.slug))
              if (localStorage.getItem('tw-saved-synced'))
                readerApi(`/api/reader/saves?slug=${encodeURIComponent(s.slug)}`, {
                  method: 'DELETE',
                }).catch(() => {})
            }}
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  )
}
