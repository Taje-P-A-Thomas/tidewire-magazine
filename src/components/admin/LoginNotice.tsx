// Friendly messages on the newsroom sign-in screen, e.g. after Google sign-in.
const NOTICES: Record<string, { tone: 'info' | 'error'; text: string }> = {
  'invite-only': {
    tone: 'info',
    text: 'This newsroom is invite-only, so that Google account can’t sign in here. Try the demo newsroom below instead: you can look around and write drafts.',
  },
  'google-off': {
    tone: 'info',
    text: 'Sign in with Google isn’t switched on for this newsroom yet. Try the demo newsroom below.',
  },
  'google-failed': {
    tone: 'error',
    text: 'Google sign-in didn’t finish. Please try again, or try the demo newsroom below.',
  },
  'demo-failed': {
    tone: 'error',
    text: 'The demo newsroom couldn’t open just now. Please try again in a moment.',
  },
}

export default function LoginNotice({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>
}) {
  const key = searchParams?.notice
  const notice = typeof key === 'string' ? NOTICES[key] : undefined
  if (!notice) return null
  return (
    <div
      className={`tw-login-notice tw-login-notice--${notice.tone}`}
      role={notice.tone === 'error' ? 'alert' : 'status'}
    >
      {notice.text}
    </div>
  )
}
