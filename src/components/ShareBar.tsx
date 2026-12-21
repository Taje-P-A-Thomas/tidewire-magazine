'use client'

import { useState } from 'react'

export default function ShareBar({ title }: { title: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="share-wrap">
      <button
        className="pill"
        onClick={async () => {
          const url = window.location.href
          if (navigator.share) {
            try {
              await navigator.share({ title, url })
              return
            } catch {}
          }
          await navigator.clipboard.writeText(url)
          setCopied(true)
          setTimeout(() => setCopied(false), 1800)
        }}
      >
        {copied ? 'Link copied' : 'Share story'}
      </button>
    </div>
  )
}
