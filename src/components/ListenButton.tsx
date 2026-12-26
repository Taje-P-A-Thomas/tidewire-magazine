'use client'

import { useEffect, useRef, useState } from 'react'

// Reads the story aloud with the browser's built-in speech engine.
export default function ListenButton() {
  const [supported, setSupported] = useState(false)
  const [state, setState] = useState<'idle' | 'playing' | 'paused'>('idle')
  const utter = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => {
    setSupported('speechSynthesis' in window)
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [])

  if (!supported) return null

  const start = () => {
    const synth = window.speechSynthesis
    const title = document.querySelector('.story-head h1')?.textContent || ''
    const body =
      (document.querySelector('.article-body > div') as HTMLElement | null)?.innerText || ''
    const u = new SpeechSynthesisUtterance(`${title}. ${body}`)
    const voice = synth.getVoices().find((v) => /en-(GB|US)/.test(v.lang))
    if (voice) u.voice = voice
    u.rate = 1
    u.onend = () => setState('idle')
    utter.current = u
    synth.cancel()
    synth.speak(u)
    setState('playing')
  }

  const click = () => {
    const synth = window.speechSynthesis
    if (state === 'idle') return start()
    if (state === 'playing') {
      synth.pause()
      setState('paused')
    } else {
      synth.resume()
      setState('playing')
    }
  }

  return (
    <span className="listen">
      <button type="button" className="pill pill-ghost" onClick={click} aria-live="polite">
        {state === 'playing' ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="5" width="4" height="14" />
            <rect x="14" y="5" width="4" height="14" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7 5l12 7-12 7z" />
          </svg>
        )}
        {state === 'idle' ? 'Listen' : state === 'playing' ? 'Pause' : 'Resume'}
      </button>
      {state !== 'idle' && (
        <button
          type="button"
          className="pill pill-ghost"
          onClick={() => {
            window.speechSynthesis.cancel()
            setState('idle')
          }}
        >
          Stop
        </button>
      )}
    </span>
  )
}
