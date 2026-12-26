import type { GlobalConfig } from 'payload'
import { revalidateSite } from '../lib/fields'

export const Site: GlobalConfig = {
  slug: 'site',
  label: 'Site settings',
  admin: { group: 'Settings' },
  access: {
    read: () => true,
    update: ({ req }) => ['editor-in-chief', 'editor'].includes(req.user?.role || ''),
  },
  hooks: { afterChange: [revalidateSite] },
  fields: [
    {
      name: 'tagline',
      type: 'text',
      defaultValue: 'Tech, culture and the people building the Caribbean’s next decade.',
    },
    {
      name: 'ticker',
      label: 'Breaking ticker',
      type: 'array',
      fields: [{ name: 'text', type: 'text', required: true }],
    },
    {
      name: 'newsletterPitch',
      type: 'textarea',
      defaultValue: 'One email every Friday. The five stories worth your time, and nothing else.',
    },
  ],
}
