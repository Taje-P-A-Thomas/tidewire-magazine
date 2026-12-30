'use client'

import { useCallback, useEffect, useState } from 'react'

// The browser side of reader accounts. The session is an httpOnly cookie, so scripts never see it;
// this file only calls the API (with a timeout) and shares who is signed in between components.

export type ReaderAccount = {
  id: number
  email: string
  name: string
  demo: boolean
  newsletter: boolean
  newsletter_frequency: 'weekly' | 'daily'
  newsletter_sections: string[]
}

const EVENT = 'tw-reader'
export const readerChanged = () => window.dispatchEvent(new Event(EVENT))

export class ReaderError extends Error {
  readonly status: number
  constructor(status: number, code: string) {
    super(code)
    this.status = status
  }
}

export async function readerApi<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  let r: Response
  try {
    r = await fetch(path, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers: init.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(12000),
    })
  } catch {
    throw new ReaderError(0, 'offline')
  }
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new ReaderError(r.status, (data as { error?: string }).error || 'server')
  return data as T
}

/** Friendly words for the server's error codes. */
export const readerMessage = (e: unknown) =>
  ({
    wrong_password: 'That email and password don’t match.',
    email_taken: 'There’s already an account with that email. Sign in instead.',
    bad_name: 'Please enter your name (2 characters or more).',
    bad_email: 'Please enter a valid email address.',
    bad_password: 'Use at least 8 characters for your password.',
    bad_credentials: 'Please enter your email and password.',
    bad_prefs: 'Please check your newsletter choices.',
    too_many: 'Too many tries from your network. Please wait 10 minutes and try again.',
    offline:
      'Reader accounts are offline right now. Saved stories stay in this browser until they’re back.',
    demo_read_only: 'The shared demo account can’t be deleted.',
    not_found: 'That story isn’t available any more.',
  })[e instanceof ReaderError ? e.message : ''] ?? 'Something went wrong. Please try again.'

/** Who is signed in, kept in step across components. status: loading | signed-out | signed-in | offline. */
export function useReader() {
  const [reader, setReader] = useState<ReaderAccount | null>(null)
  const [status, setStatus] = useState<'loading' | 'signed-out' | 'signed-in' | 'offline'>(
    'loading',
  )
  const load = useCallback(async () => {
    try {
      const { reader } = await readerApi<{ reader: ReaderAccount | null }>('/api/reader/auth')
      setReader(reader)
      setStatus(reader ? 'signed-in' : 'signed-out')
    } catch (e) {
      setReader(null)
      setStatus(
        e instanceof ReaderError && e.status >= 400 && e.status < 500 ? 'signed-out' : 'offline',
      )
    }
  }, [])
  useEffect(() => {
    load()
    window.addEventListener(EVENT, load)
    return () => window.removeEventListener(EVENT, load)
  }, [load])
  return { reader, status, reload: load }
}
