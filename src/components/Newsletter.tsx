'use client'

import { useState } from 'react'

export default function Newsletter({ pitch }: { pitch: string }) {
  const [done, setDone] = useState(false)
  return (
    <section className="newsletter">
      <div>
        <p className="kicker">The Friday Wire</p>
        <h2>Five stories. One email. Every Friday.</h2>
        <p>{pitch}</p>
      </div>
      {done ? (
        <p className="nl-done" role="status">
          You’re in (demo only: nothing was sent or saved).
        </p>
      ) : (
        <form
          className="nl-form"
          onSubmit={(e) => {
            e.preventDefault()
            setDone(true)
          }}
        >
          <label className="sr-only" htmlFor="nl-email">
            Email address
          </label>
          <input id="nl-email" type="email" required placeholder="you@example.com" />
          <button type="submit">Subscribe</button>
        </form>
      )}
    </section>
  )
}
