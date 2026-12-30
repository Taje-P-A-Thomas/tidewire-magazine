import type { Metadata } from 'next'
import { getCategories } from '@/lib/queries'
import ReaderAccountPanel from '@/components/reader/ReaderAccountPanel'

export const metadata: Metadata = { title: 'Your account', robots: { index: false } }

export default async function AccountPage() {
  const categories = await getCategories()
  return (
    <div className="wrap">
      <header className="page-head">
        <p className="kicker">Readers</p>
        <h1>Your account</h1>
        <p className="muted">
          Free and optional. Keep saved stories on every device and pick what the newsletter brings
          you. Reading never needs an account.
        </p>
      </header>
      <div style={{ minHeight: '50vh' }}>
        <ReaderAccountPanel
          sections={categories.map((c) => ({ slug: c.slug as string, name: c.name }))}
        />
      </div>
    </div>
  )
}
