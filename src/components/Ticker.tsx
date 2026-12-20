'use client'

export default function Ticker({ items }: { items: string[] }) {
  if (!items.length) return null
  const row = [...items, ...items]
  return (
    <div className="ticker" role="region" aria-label="Latest headlines">
      <span className="ticker-label">
        <span className="dot" /> Live
      </span>
      <div className="ticker-track">
        <div className="ticker-move">
          {row.map((t, i) => (
            <span key={i} aria-hidden={i >= items.length}>
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
