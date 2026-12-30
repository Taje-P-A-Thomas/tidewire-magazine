'use client'

import Link from 'next/link'
import { useState } from 'react'
import { readerApi, readerChanged, readerMessage, useReader } from '@/lib/readerClient'

// The Friday Wire sign-up. Signed out it takes an email; signed in it uses the account, and the
// choices (weekly or daily, which sections) are on the account page. Nothing is ever sent: demo.
export default function Newsletter({ pitch }: { pitch: string }) {
  const { reader } = useReader()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [err, setErr] = useState('')

  async function join(e: React.FormEvent) {
    e.preventDefault()
    setState('sending')
    try {
      await readerApi('/api/reader/newsletter', {
        body: reader
          ? {
              newsletter: true,
              frequency: reader.newsletter_frequency,
              sections: reader.newsletter_sections,
            }
          : { email },
      })
      setState('done')
      if (reader) readerChanged()
    } catch (e) {
      setErr(readerMessage(e))
      setState('error')
    }
  }

  const subscribed = reader?.newsletter
  return (
    <section className="newsletter">
      <div>
        <p className="kicker">The Friday Wire</p>
        <h2>Five stories. One email. Every Friday.</h2>
        <p>{pitch}</p>
      </div>
      {state === 'done' || subscribed ? (
        <p className="nl-done" role="status">
          {reader ? `You’re on the list as ${reader.email}. ` : 'You’re on the list. '}
          <span className="nl-note">Demo only: nothing is ever emailed.</span>{' '}
          {reader && (
            <Link href="/account" className="nl-link">
              Change your choices
            </Link>
          )}
        </p>
      ) : (
        <form className="nl-form" onSubmit={join}>
          {reader ? (
            <p className="nl-as">As {reader.email}</p>
          ) : (
            <>
              <label className="sr-only" htmlFor="nl-email">
                Email address
              </label>
              <input
                id="nl-email"
                type="email"
                required
                maxLength={120}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </>
          )}
          <button type="submit" disabled={state === 'sending'}>
            {state === 'sending' ? 'Joining…' : 'Subscribe'}
          </button>
          {state === 'error' && (
            <p className="nl-error" role="alert">
              {err}
            </p>
          )}
        </form>
      )}
    </section>
  )
}
