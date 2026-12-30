import {
  currentReader,
  rateLimit,
  signIn,
  signInDemo,
  signOut,
  signUp,
} from '@/lib/readers/accounts'
import { sessionCookie, signUpProblem } from '@/lib/readers/crypto'
import { fail, handle, json, readBody } from '@/lib/readers/http'

export const dynamic = 'force-dynamic'

/** The signed-in reader, or `{ reader: null }`. */
export async function GET(req: Request) {
  return handle(req, async () => json({ reader: await currentReader(req) }))
}

/** `{ action: 'signup' | 'signin' | 'demo' | 'signout' }`; the session goes in an httpOnly cookie. */
export async function POST(req: Request) {
  return handle(req, async () => {
    const b = await readBody(req)
    if (b.action === 'signout') {
      await signOut(req)
      return json({ ok: true }, 200, sessionCookie(null))
    }
    if (b.action === 'demo') {
      await rateLimit(req, 'demo', 20)
      const out = await signInDemo()
      return json({ reader: out.reader }, 200, sessionCookie(out.token, out.days))
    }
    if (b.action === 'signup') {
      const problem = signUpProblem(b)
      if (problem) return fail(problem)
      await rateLimit(req, 'signup', 5)
      const out = await signUp(b.name as string, b.email as string, b.password as string)
      return json({ reader: out.reader }, 201, sessionCookie(out.token, out.days))
    }
    if (b.action === 'signin') {
      if (typeof b.email !== 'string' || typeof b.password !== 'string' || !b.email || !b.password)
        return fail('bad_credentials')
      await rateLimit(req, 'signin', 10)
      const out = await signIn(b.email, b.password)
      if (!out) return fail('wrong_password', 401)
      return json({ reader: out.reader }, 200, sessionCookie(out.token, out.days))
    }
    return fail('bad_action')
  })
}
