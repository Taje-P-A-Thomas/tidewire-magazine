import type { Field } from 'payload'

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80)

export const slugField = (from: string): Field => ({
  name: 'slug',
  type: 'text',
  index: true,
  unique: true,
  admin: { position: 'sidebar', description: 'Filled in from the title if left empty.' },
  hooks: {
    beforeValidate: [
      ({ value, data }) =>
        value ? slugify(String(value)) : data?.[from] ? slugify(String(data[from])) : value,
    ],
  },
})

// After any content change, refresh the cached public pages so a published
// edit shows on the site within seconds (on-demand ISR).
export const revalidateSite = async ({
  req,
}: {
  req: { context?: Record<string, unknown>; user?: { role?: string | null } | null }
}) => {
  if (req?.context?.skipRevalidate) return
  // Demo drafts never reach the public site, so there is nothing to refresh.
  if (req?.user?.role === 'demo') return
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    // Outside a Next.js request (seed script): nothing to revalidate.
  }
}
