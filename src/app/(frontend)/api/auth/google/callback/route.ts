import { payload } from '@/lib/queries'
import { allowedEditorEmails, isDemo } from '@/lib/access'
import {
  clearGoogleStateCookie,
  finishGoogleSignIn,
  googleEnabled,
  readStateCookie,
  safeEqual,
} from '@/lib/google'
import { adminRoute, signInAs, unguessablePassword } from '@/lib/session'

export const dynamic = 'force-dynamic'

const redirect = (req: Request, path: string, cookies: string[] = []) => {
  const headers = new Headers({
    Location: new URL(path, req.url).toString(),
    'Cache-Control': 'no-store',
  })
  for (const c of cookies) headers.append('Set-Cookie', c)
  return new Response(null, { status: 303, headers })
}

// Step 2 of "Sign in with Google": Google sends the visitor back here with a code.
// Only addresses on EDITOR_EMAILS get in; everyone else is pointed to the demo newsroom.
export async function GET(req: Request) {
  const p = await payload()
  const login = (notice: string) =>
    redirect(req, adminRoute(p, `/login?notice=${notice}`), [clearGoogleStateCookie()])
  if (!googleEnabled()) return login('google-off')

  const params = new URL(req.url).searchParams
  const saved = readStateCookie(req)
  const state = params.get('state') || ''
  const code = params.get('code') || ''
  if (params.get('error') || !code || !saved || !state || !safeEqual(state, saved.state))
    return login('google-failed')

  let identity
  try {
    identity = await finishGoogleSignIn(code, saved.verifier, saved.nonce)
  } catch (e) {
    p.logger.warn({ msg: 'Google sign-in failed', err: e instanceof Error ? e.message : e })
    return login('google-failed')
  }

  if (!allowedEditorEmails().includes(identity.email)) return login('invite-only')

  try {
    const found = await p.find({
      collection: 'users',
      where: { email: { equals: identity.email } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    let user = found.docs[0]
    if (user && isDemo(user)) return login('invite-only')
    if (!user) {
      // First Google sign-in for an invited editor: create their account (same role as the first editor sign-up).
      user = await p.create({
        collection: 'users',
        overrideAccess: true,
        context: { trustedServerCreate: true },
        data: {
          email: identity.email,
          name: identity.name || 'Editor',
          role: 'editor-in-chief',
          password: unguessablePassword(),
        },
      })
    }
    const cookie = await signInAs(p, user.id)
    return redirect(req, adminRoute(p), [cookie, clearGoogleStateCookie()])
  } catch (e) {
    p.logger.error({ msg: 'Google sign-in could not open the newsroom', err: e })
    return login('google-failed')
  }
}
