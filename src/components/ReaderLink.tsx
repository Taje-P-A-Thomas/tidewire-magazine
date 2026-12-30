'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { useReader } from '@/lib/readerClient'
import { clearSavedAfterSignOut, syncSavedFromAccount } from './SaveButton'

// The account button in the header. It also keeps "Saved stories" in step with the account: once
// per visit when signed in, and clears the account's copy from this browser after signing out.
export default function ReaderLink() {
  const { reader, status } = useReader()
  useEffect(() => {
    if (status === 'signed-in') {
      if (!sessionStorage.getItem('tw-saved-session')) {
        syncSavedFromAccount().then((ok) => ok && sessionStorage.setItem('tw-saved-session', '1'))
      }
    } else if (status === 'signed-out') {
      sessionStorage.removeItem('tw-saved-session')
      clearSavedAfterSignOut()
    }
  }, [status])
  const label = reader ? `Your account (${reader.name})` : 'Sign in'
  return (
    <Link href="/account" className="icon-btn" aria-label={label} title={label}>
      {reader ? (
        <span className="avatar" aria-hidden="true">
          {reader.name.slice(0, 1).toUpperCase()}
        </span>
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </svg>
      )}
    </Link>
  )
}
