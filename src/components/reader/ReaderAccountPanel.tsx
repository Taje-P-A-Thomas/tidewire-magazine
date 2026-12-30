'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  readerApi,
  readerChanged,
  readerMessage,
  useReader,
  type ReaderAccount,
} from '@/lib/readerClient'
import { readSaved } from '../SaveButton'
import ReaderSignIn from './ReaderSignIn'

type Section = { slug: string; name: string }

// /account: sign in, then newsletter choices, saved stories, sign out and delete account.
export default function ReaderAccountPanel({ sections }: { sections: Section[] }) {
  const { reader, status } = useReader()
  if (status === 'loading')
    return (
      <p className="muted" role="status">
        Loading…
      </p>
    )
  if (!reader) return <ReaderSignIn offline={status === 'offline'} />
  return <SignedIn reader={reader} sections={sections} />
}

function SignedIn({ reader, sections }: { reader: ReaderAccount; sections: Section[] }) {
  const [newsletter, setNewsletter] = useState(reader.newsletter)
  const [frequency, setFrequency] = useState(reader.newsletter_frequency)
  const [picked, setPicked] = useState<string[]>(reader.newsletter_sections)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [saved, setSaved] = useState(0)
  const [confirmDelete, setConfirmDelete] = useState(false)
  useEffect(() => {
    const sync = () => setSaved(readSaved().length)
    sync()
    window.addEventListener('tw-saved', sync)
    return () => window.removeEventListener('tw-saved', sync)
  }, [])

  async function savePrefs(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    try {
      await readerApi('/api/reader/newsletter', {
        body: { newsletter, frequency, sections: picked },
      })
      setMsg({
        ok: true,
        text: newsletter
          ? 'Saved. You’re on the list (demo: nothing is emailed).'
          : 'Saved. You’re off the list.',
      })
      readerChanged()
    } catch (e) {
      setMsg({ ok: false, text: readerMessage(e) })
    }
  }

  async function signOut() {
    await readerApi('/api/reader/auth', { body: { action: 'signout' } }).catch(() => {})
    readerChanged()
  }

  async function remove() {
    try {
      await readerApi('/api/reader/account', { method: 'DELETE' })
      readerChanged()
    } catch (e) {
      setMsg({ ok: false, text: readerMessage(e) })
    }
  }

  return (
    <div className="reader-grid">
      <section className="reader-card">
        <p className="kicker">Signed in</p>
        <h2 className="reader-name">{reader.name}</h2>
        <p className="muted">{reader.email}</p>
        {reader.demo && (
          <p className="note note-pending">
            This is the shared demo reader. Please don’t add anything personal.
          </p>
        )}
        <p>
          <Link href="/saved" className="more">
            {saved === 1 ? '1 saved story' : `${saved} saved stories`} →
          </Link>
        </p>
        <p className="muted small">Your saved stories follow you to any device you sign in on.</p>
        <div className="reader-actions">
          <button className="pill pill-ghost" onClick={signOut}>
            Sign out
          </button>
          {!reader.demo &&
            (confirmDelete ? (
              <>
                <button className="pill btn-danger" onClick={remove}>
                  Yes, delete my account
                </button>
                <button className="pill pill-ghost" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </button>
              </>
            ) : (
              <button className="pill pill-ghost" onClick={() => setConfirmDelete(true)}>
                Delete account
              </button>
            ))}
        </div>
      </section>
      <form className="reader-card reader-form" onSubmit={savePrefs}>
        <p className="kicker">The Friday Wire</p>
        <h2 className="reader-name">Newsletter</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={newsletter}
            onChange={(e) => setNewsletter(e.target.checked)}
          />
          Send me the newsletter
        </label>
        <fieldset disabled={!newsletter}>
          <legend>How often</legend>
          {(['weekly', 'daily'] as const).map((f) => (
            <label key={f} className="check">
              <input
                type="radio"
                name="frequency"
                checked={frequency === f}
                onChange={() => setFrequency(f)}
              />
              {f === 'weekly' ? 'Weekly, on Fridays' : 'Daily briefing'}
            </label>
          ))}
        </fieldset>
        <fieldset disabled={!newsletter}>
          <legend>Sections I want most (none picked = all)</legend>
          {sections.map((s) => (
            <label key={s.slug} className="check">
              <input
                type="checkbox"
                checked={picked.includes(s.slug)}
                onChange={(e) =>
                  setPicked(
                    e.target.checked ? [...picked, s.slug] : picked.filter((x) => x !== s.slug),
                  )
                }
              />
              {s.name}
            </label>
          ))}
        </fieldset>
        {msg && (
          <p
            className={`note ${msg.ok ? 'note-success' : 'note-error'}`}
            role={msg.ok ? 'status' : 'alert'}
          >
            {msg.text}
          </p>
        )}
        <button className="btn-primary">Save my choices</button>
      </form>
    </div>
  )
}
