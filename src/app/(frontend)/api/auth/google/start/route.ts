import { googleEnabled, startGoogleSignIn } from '@/lib/google'

export const dynamic = 'force-dynamic'

// Step 1 of "Sign in with Google": send the visitor to Google's consent screen.
export async function GET() {
  if (!googleEnabled()) {
    return new Response(
      'Sign in with Google isn’t switched on for this newsroom. (Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and NEXT_PUBLIC_SERVER_URL to enable it.) You can still try the demo newsroom at /admin/login.',
      {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      },
    )
  }
  const { url, cookie } = startGoogleSignIn()
  return new Response(null, {
    status: 302,
    headers: { Location: url, 'Set-Cookie': cookie, 'Cache-Control': 'no-store' },
  })
}
