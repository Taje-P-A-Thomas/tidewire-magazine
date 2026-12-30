import { deleteAccount } from '@/lib/readers/accounts'
import { sessionCookie } from '@/lib/readers/crypto'
import { fail, handle, json, requireReader } from '@/lib/readers/http'

export const dynamic = 'force-dynamic'

/** Deletes the signed-in reader's account, saves and sessions (the shared demo can't be deleted). */
export async function DELETE(req: Request) {
  return handle(req, async () => {
    const reader = await requireReader(req)
    if (!(await deleteAccount(reader))) return fail('demo_read_only', 403)
    return json({ ok: true }, 200, sessionCookie(null))
  })
}
