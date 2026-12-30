import { currentReader, rateLimit } from '@/lib/readers/accounts'
import { validEmail } from '@/lib/readers/crypto'
import { fail, handle, json, readBody, requireReader } from '@/lib/readers/http'
import { cleanPrefs, setPrefs, subscribe } from '@/lib/readers/newsletter'
import { sectionSlugs } from '@/lib/readers/stories'

export const dynamic = 'force-dynamic'

/**
 * Signed out: `{ email, frequency?, sections? }` joins the list. Signed in: the same choices (and
 * `newsletter: false` to leave) are saved on the account. Nothing is ever emailed in this demo.
 */
export async function POST(req: Request) {
  return handle(req, async () => {
    const b = await readBody(req)
    const prefs = cleanPrefs(b, await sectionSlugs())
    if (!prefs) return fail('bad_prefs')
    const reader = await currentReader(req)
    if (reader) {
      await setPrefs(reader, prefs)
      return json({ ok: true, prefs })
    }
    if (!validEmail(b.email)) return fail('bad_email')
    await rateLimit(req, 'newsletter', 10)
    await subscribe(b.email, prefs)
    return json({ ok: true, prefs }, 201)
  })
}

/** The signed-in reader's choices. */
export async function GET(req: Request) {
  return handle(req, async () => {
    const r = await requireReader(req)
    return json({
      prefs: {
        newsletter: r.newsletter,
        frequency: r.newsletter_frequency,
        sections: r.newsletter_sections,
      },
    })
  })
}
