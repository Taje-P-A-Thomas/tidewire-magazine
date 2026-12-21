import type { Metadata } from 'next'
import SavedList from '@/components/SavedList'

export const metadata: Metadata = { title: 'Saved stories' }

export default function SavedPage() {
  return (
    <div className="wrap">
      <header className="page-head">
        <p className="kicker">Your reading list</p>
        <h1>Saved stories</h1>
        <p className="muted">Stories you save are kept in this browser only. No account needed.</p>
      </header>
      <SavedList />
    </div>
  )
}
