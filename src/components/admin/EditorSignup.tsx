'use client'

import { useState } from 'react'

// Only shown until the newsroom has its first real editor. The server still
// checks the address against EDITOR_EMAILS, so nobody else can sign up.
export default function EditorSignup() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <details className="tw-signup">
      <summary>Invited editor? Create your account</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          const email = String(f.get('email') || '').trim()
          const password = String(f.get('password') || '')
          const name = String(f.get('name') || '').trim() || 'Editor'
          if (password.length < 8) return setError('Use a password of at least 8 characters.')
          setBusy(true)
          setError('')
          try {
            const res = await fetch('/api/users', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, password, name }),
            })
            if (!res.ok)
              throw new Error(
                res.status === 403
                  ? 'This newsroom is invite-only: that address isn’t on the list.'
                  : 'Couldn’t create the account. Please try again.',
              )
            const login = await fetch('/api/users/login', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, password }),
            })
            if (!login.ok) throw new Error('Account created. Sign in above with your new password.')
            window.location.assign('/admin')
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong.')
            setBusy(false)
          }
        }}
      >
        <label>
          Name
          <input name="name" autoComplete="name" />
        </label>
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </label>
        {error && (
          <p className="tw-signup-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy}>
          {busy ? 'Creating…' : 'Create editor account'}
        </button>
      </form>
    </details>
  )
}
