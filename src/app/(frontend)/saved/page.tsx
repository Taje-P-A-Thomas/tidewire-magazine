import type { Metadata } from 'next'
import Link from 'next/link'
import SavedList from '@/components/SavedList'

export const metadata: Metadata = { title: 'Saved stories' }

export default function SavedPage() {
  return (
    <div className="wrap">
      <header className="page-head">
        <p className="kicker">Your reading list</p>
        <h1>Saved stories</h1>
        <p className="muted">
          Stories you save are kept in this browser, no account needed.{' '}
          <Link href="/account" className="more">
            Sign in
          </Link>{' '}
          to keep them on every device.
        </p>
      </header>
      <div style={{ minHeight: '50vh' }}>
        <SavedList />
      </div>
    </div>
  )
}
