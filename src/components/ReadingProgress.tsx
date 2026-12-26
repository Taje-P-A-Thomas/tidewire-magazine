'use client'

import { useEffect, useState } from 'react'

export default function ReadingProgress({ slug }: { slug: string }) {
  const [p, setP] = useState(0)
  useEffect(() => {
    const onScroll = () => {
      const el = document.querySelector('.article-body') as HTMLElement | null
      if (!el) return
      const r = el.getBoundingClientRect()
      const total = r.height - window.innerHeight * 0.6
      setP(Math.min(1, Math.max(0, -r.top / Math.max(total, 1))))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    // Count one view per browser session.
    const key = `tw-viewed-${slug}`
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1')
      fetch('/api/views', {
        method: 'POST',
        body: JSON.stringify({ slug }),
        headers: { 'content-type': 'application/json' },
      }).catch(() => {})
    }
    return () => window.removeEventListener('scroll', onScroll)
  }, [slug])
  return <div className="progress" style={{ transform: `scaleX(${p})` }} aria-hidden />
}
