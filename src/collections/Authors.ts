import type { CollectionConfig } from 'payload'
import { slugField, revalidateSite } from '../lib/fields'
import { isStaff } from '../lib/access'

export const Authors: CollectionConfig = {
  slug: 'authors',
  admin: { useAsTitle: 'name', group: 'Newsroom', defaultColumns: ['name', 'role', 'location'] },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => req.user?.role === 'editor-in-chief',
  },
  hooks: { afterChange: [revalidateSite] },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'role', type: 'text', required: true, defaultValue: 'Contributing writer' },
    { name: 'location', type: 'text' },
    { name: 'bio', type: 'textarea' },
    {
      name: 'tone',
      type: 'text',
      defaultValue: '#0ea5e9',
      admin: { description: 'Avatar colour (hex)' },
    },
  ],
}
