import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

// Who may create an editor account. Sign-up is closed unless the address is in
// EDITOR_EMAILS (comma separated), so a public demo can't be taken over by
// whoever opens /admin first.
const allowed = () =>
  (process.env.EDITOR_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role'],
    group: 'Newsroom',
  },
  auth: true,
  access: {
    create: ({ req }) => Boolean(req.user && req.user.role === 'editor-in-chief'),
    update: ({ req, id }) => Boolean(req.user && (req.user.role === 'editor-in-chief' || req.user.id === id)),
    delete: ({ req }) => Boolean(req.user && req.user.role === 'editor-in-chief'),
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation !== 'create') return data
        // The very first account (created from /admin) must be on the allow list.
        if (!req.user) {
          const email = String(data?.email || '').toLowerCase()
          if (!allowed().includes(email)) {
            throw new APIError('Editor sign-up is closed for this demo.', 403, undefined, true)
          }
          return { ...data, role: 'editor-in-chief' }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, defaultValue: 'Editor' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'writer',
      options: [
        { label: 'Editor-in-chief', value: 'editor-in-chief' },
        { label: 'Editor', value: 'editor' },
        { label: 'Writer', value: 'writer' },
      ],
      access: {
        update: ({ req }) => req.user?.role === 'editor-in-chief',
      },
    },
  ],
}
