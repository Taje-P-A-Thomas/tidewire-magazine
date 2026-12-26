import type { CollectionConfig } from 'payload'
import { slugField, revalidateSite } from '../lib/fields'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: { useAsTitle: 'name', group: 'Content', defaultColumns: ['name', 'slug', 'color'] },
  access: {
    read: () => true,
    create: ({ req }) => ['editor-in-chief', 'editor'].includes(req.user?.role || ''),
    update: ({ req }) => ['editor-in-chief', 'editor'].includes(req.user?.role || ''),
    delete: ({ req }) => req.user?.role === 'editor-in-chief',
  },
  hooks: { afterChange: [revalidateSite], afterDelete: [revalidateSite] },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'description', type: 'textarea' },
    {
      name: 'color',
      type: 'text',
      required: true,
      defaultValue: '#0ea5e9',
      admin: { description: 'A hex colour used for this section, e.g. #0ea5e9' },
      validate: (v: unknown) =>
        typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)
          ? true
          : 'Use a 6-digit hex colour like #0ea5e9',
    },
    { name: 'order', type: 'number', defaultValue: 10, admin: { position: 'sidebar' } },
  ],
}
