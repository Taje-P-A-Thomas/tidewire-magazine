'use client'

import { useAuth } from '@payloadcms/ui'

// Shown across the admin while someone is using the shared demo account.
export default function DemoBanner() {
  const { user } = useAuth<{ role?: string }>()
  if (user?.role !== 'demo') return null
  return (
    <div className="tw-demo-banner" role="status">
      <strong>Demo newsroom:</strong> you can look around and draft, but nothing you do goes live. Drafts are cleared after 24 hours.{' '}
      <a href="/">Back to the magazine</a>
    </div>
  )
}
