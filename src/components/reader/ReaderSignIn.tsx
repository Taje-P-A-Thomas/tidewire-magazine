'use client'

import { useState } from 'react'
import { readerApi, readerChanged, readerMessage } from '@/lib/readerClient'

// Sign in, create a reader account, or try the shared demo reader with one tap.
export default function ReaderSignIn({ offline }: { offline: boolean }) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function go(body: Record<string, unknown>) {
    setBusy(true)
    setErr('')
    try {
      await readerApi('/api/reader/auth', { body })
      readerChanged()
    } catch (e) {
      setErr(readerMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="reader-card">
      {offline && <p className="note note-pending">{readerMessage(new Error('offline'))}</p>}
      <div className="segmented" role="tablist" aria-label="Sign in or create an account">
        {(['signin', 'signup'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m)
              setErr('')
            }}
          >
            {m === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        ))}
      </div>
      <form
        className="reader-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (mode === 'signup' && password.length < 8)
            return setErr('Use at least 8 characters for your password.')
          go(
            mode === 'signup'
              ? { action: 'signup', name, email, password }
              : { action: 'signin', email, password },
          )
        }}
      >
        {mode === 'signup' && (
          <label>
            <span>Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              minLength={2}
              maxLength={60}
            />
          </label>
        )}
        <label>
          <span>Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            maxLength={120}
          />
        </label>
        <label>
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            required
            maxLength={200}
            aria-describedby={mode === 'signup' ? 'pw-hint' : undefined}
          />
          {mode === 'signup' && (
            <small id="pw-hint" className="muted">
              At least 8 characters.
            </small>
          )}
        </label>
        {err && (
          <p className="note note-error" role="alert">
            {err}
          </p>
        )}
        <button className="btn-primary" disabled={busy || !email || !password}>
          {busy ? 'One moment…' : mode === 'signup' ? 'Create my account' : 'Sign in'}
        </button>
      </form>
      <p className="reader-or">or</p>
      <button
        type="button"
        className="pill pill-ghost reader-demo"
        disabled={busy}
        onClick={() => go({ action: 'demo' })}
      >
        Try the demo reader account
      </button>
      <p className="muted small">
        The demo account is shared with other visitors and keeps its 20 newest saves.
      </p>
    </div>
  )
}
