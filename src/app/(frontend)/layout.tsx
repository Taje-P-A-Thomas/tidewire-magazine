import React from 'react'
import Link from 'next/link'
import type { Metadata, Viewport } from 'next'
import { draftMode } from 'next/headers'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/inter'
import './styles.css'
import './home.css'
import './story.css'
import './footer-and-reader-tools.css'
import './reader-accounts.css'
import { getCategories, getSite } from '@/lib/queries'
import Ticker from '@/components/Ticker'
import ThemeToggle from '@/components/ThemeToggle'
import ReaderLink from '@/components/ReaderLink'

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SERVER_URL || 'https://tidewire-magazine.vercel.app',
  ),
  openGraph: {
    siteName: 'Tidewire',
    title: 'Tidewire — Caribbean tech & culture',
    description:
      'A concept magazine about Caribbean technology and culture, run on Payload CMS with a custom Next.js front end.',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Tidewire logo and tagline' }],
    type: 'website',
  },
  twitter: { card: 'summary_large_image', images: ['/og.jpg'] },
  alternates: { types: { 'application/rss+xml': [{ url: '/feed.xml', title: 'Tidewire' }] } },
  title: { default: 'Tidewire — Caribbean tech & culture', template: '%s · Tidewire' },
  description:
    'Tidewire is a concept magazine about Caribbean technology and culture: a headless CMS (Payload) with a custom Next.js front end, built by Taje Thomas.',
}

export const viewport: Viewport = { themeColor: '#f6f3ec' }

const themeScript = `try{var t=localStorage.getItem('tw-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [categories, site, draft] = await Promise.all([getCategories(), getSite(), draftMode()])
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Jamaica',
  })
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        {draft.isEnabled && (
          <div className="draft-bar">
            Preview mode: you’re seeing unpublished changes.{' '}
            <a href="/api/exit-preview">Exit preview</a>
          </div>
        )}
        <header className="site-header">
          <div className="topline wrap">
            <span>{today}</span>
            <span className="topline-right">
              <Link href="/search" className="icon-btn" aria-label="Search">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </Link>
              <Link href="/saved" className="icon-btn" aria-label="Saved stories">
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 3h12v18l-6-4-6 4z" />
                </svg>
              </Link>
              <ReaderLink />
              <ThemeToggle />
              <Link href="/admin" className="pill pill-ghost">
                Newsroom
              </Link>
            </span>
          </div>
          <div className="masthead wrap">
            <Link href="/" className="logo" aria-label="Tidewire home">
              Tide<span>wire</span>
            </Link>
            <p className="tagline">{site.tagline}</p>
          </div>
          <nav className="sections wrap" aria-label="Sections">
            <Link href="/">Top stories</Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/section/${c.slug}`}
                style={{ ['--accent' as string]: c.color }}
              >
                {c.name}
              </Link>
            ))}
          </nav>
          <Ticker items={(site.ticker || []).map((t) => t.text)} />
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">
          <div className="wrap footer-grid">
            <div>
              <p className="logo logo-sm logo-row">
                <svg aria-hidden="true" viewBox="0 0 64 64" className="logo-mark">
                  <rect width="64" height="64" rx="14" fill="#14130f" />
                  <text
                    x="32"
                    y="37"
                    textAnchor="middle"
                    fontFamily="Georgia, serif"
                    fontWeight="700"
                    fontSize="37"
                    fill="#f6f3ec"
                  >
                    T
                  </text>
                  <path
                    d="M11.5 46.5c7-5.5 14-5.5 20.5 0s13.5 5.5 20.5 0"
                    fill="none"
                    stroke="#0ea5e9"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="logo-word">
                  Tide<span>wire</span>
                </span>
              </p>
              <p className="muted">
                A concept magazine. Tidewire, its writers and the companies in its stories are
                fictional. Designed and built by Taje Thomas.
              </p>
            </div>
            <div>
              <p className="footer-h">Sections</p>
              {categories.map((c) => (
                <Link key={c.id} href={`/section/${c.slug}`}>
                  {c.name}
                </Link>
              ))}
              <a href="/feed.xml">RSS feed</a>
              <Link href="/account">Reader account</Link>
            </div>
            <div>
              <p className="footer-h">How it’s built</p>
              <p className="muted">
                Payload CMS 3 (headless) · Next.js 16 · PostgreSQL on Neon · on-demand revalidation
                · Vercel
              </p>
              <form method="post" action="/api/auth/demo" className="demo-cta">
                <button type="submit" className="pill">
                  Try the demo newsroom
                </button>
                <span className="muted">See the CMS with one tap. Nothing you do goes live.</span>
              </form>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
