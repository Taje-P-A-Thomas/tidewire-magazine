import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { allowedEditorEmails, isDemo } from '../lib/access'

// Who may create an editor account. Sign-up is closed unless the address is in
// EDITOR_EMAILS (comma separated), so a public demo can't be taken over by
// whoever opens /admin first.
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role'],
    group: 'Newsroom',
  },
  auth: true,
  access: {
    // The demo account can see only itself, and can't change anything here (not even its own password).
    read: ({ req }) => {
      if (!req.user) return false
      if (isDemo(req.user)) return { id: { equals: req.user.id } }
      return true
    },
    create: async ({ req, data }) => {
      if (req.user) return req.user.role === 'editor-in-chief'
      // Signed out: only an allow-listed address, and only while the newsroom has no real editor yet
      // (the same rule as Payload's "create first user" screen, which the demo account would otherwise hide).
      const email = String(data?.email || '').toLowerCase()
      if (!email || !allowedEditorEmails().includes(email)) return false
      const staff = await req.payload.count({
        collection: 'users',
        where: { role: { not_equals: 'demo' } },
        overrideAccess: true,
        req,
      })
      return staff.totalDocs === 0
    },
    update: ({ req, id }) =>
      Boolean(
        req.user &&
        !isDemo(req.user) &&
        (req.user.role === 'editor-in-chief' || String(req.user.id) === String(id)),
      ),
    delete: ({ req }) => Boolean(req.user && req.user.role === 'editor-in-chief'),
    unlock: ({ req }) => Boolean(req.user && req.user.role === 'editor-in-chief'),
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req, context }) => {
        if (operation !== 'create') return data
        // Accounts made by the server itself (the demo account, Google sign-in
        // for an allow-listed address) set their own role.
        if (context?.trustedServerCreate && !req.user) return data
        // The very first account (created from /admin) must be on the allow list.
        if (!req.user) {
          const email = String(data?.email || '').toLowerCase()
          if (!allowedEditorEmails().includes(email)) {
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
        { label: 'Demo visitor (read-only)', value: 'demo' },
      ],
      access: {
        update: ({ req }) => req.user?.role === 'editor-in-chief',
      },
    },
  ],
}
