import { payload } from '@/lib/queries'
import { cleanupDemoDrafts, ensureDemoUser } from '@/lib/demo'
import { adminRoute, sameOrigin, signInAs } from '@/lib/session'

export const dynamic = 'force-dynamic'

const redirect = (req: Request, path: string, cookie?: string) => {
  const headers = new Headers({
    Location: new URL(path, req.url).toString(),
    'Cache-Control': 'no-store',
  })
  if (cookie) headers.append('Set-Cookie', cookie)
  return new Response(null, { status: 303, headers })
}

// "Try the demo newsroom": signs the visitor in as the shared, read-only demo
// account and opens the admin. POST only, from this site's own pages.
export async function POST(req: Request) {
  const p = await payload()
  if (!sameOrigin(req))
    return new Response('Open the demo from the newsroom sign-in page.', { status: 403 })
  try {
    const demo = await ensureDemoUser(p)
    await cleanupDemoDrafts(p, demo.id)
    const cookie = await signInAs(p, demo.id)
    return redirect(req, adminRoute(p), cookie)
  } catch (e) {
    p.logger.error({ msg: 'Demo sign-in failed', err: e })
    return redirect(req, adminRoute(p, '/login?notice=demo-failed'))
  }
}

// A plain visit (e.g. a shared link) goes to the sign-in page, where the button is.
export async function GET(req: Request) {
  const p = await payload()
  return redirect(req, adminRoute(p, '/login'))
}
