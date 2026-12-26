import 'server-only'
import type { Payload } from 'payload'
import { DEMO_ROLE } from './access'
import { unguessablePassword } from './session'

// The shared "demo newsroom" account. It uses a reserved .example address, so
// it can never receive mail, and a random password that is thrown away: the
// only way in is the "Try the demo newsroom" button.
export const DEMO_EMAIL = 'demo@tidewire.example'
export const DEMO_DRAFT_TTL_HOURS = 24

/** Finds the demo account, creating it the first time. */
export async function ensureDemoUser(payload: Payload) {
  const found = await payload.find({
    collection: 'users',
    where: { email: { equals: DEMO_EMAIL } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const existing = found.docs[0]
  if (existing) {
    if (existing.role !== DEMO_ROLE)
      throw new Error('The demo address belongs to a non-demo account.')
    return existing
  }
  return payload.create({
    collection: 'users',
    overrideAccess: true,
    context: { trustedServerCreate: true },
    data: {
      email: DEMO_EMAIL,
      name: 'Demo visitor',
      role: DEMO_ROLE,
      password: unguessablePassword(),
    },
  })
}

/** Removes demo drafts older than a day, so the sandbox never fills up. */
export async function cleanupDemoDrafts(payload: Payload, demoUserId: number | string) {
  const cutoff = new Date(Date.now() - DEMO_DRAFT_TTL_HOURS * 3600 * 1000).toISOString()
  try {
    await payload.delete({
      collection: 'articles',
      overrideAccess: true,
      context: { skipRevalidate: true },
      where: {
        and: [
          { createdBy: { equals: demoUserId } },
          { _status: { not_equals: 'published' } },
          { createdAt: { less_than: cutoff } },
        ],
      },
    })
  } catch (e) {
    payload.logger.warn({ msg: 'Demo draft clean-up skipped', err: e })
  }
}
