import type { Access, CollectionConfig, Where } from 'payload'
import { Forbidden } from 'payload'
import { slugField, revalidateSite } from '../lib/fields'
import { isDemo } from '../lib/access'
import { lexicalToPlain, readMinutesFor } from '../lib/text'

const siteUrl = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id?: unknown }).id : v)

// The demo account may only touch drafts it started itself, and those can never be published.
const demoOwnDrafts = (userId: number | string): Where => ({
  and: [{ createdBy: { equals: userId } }, { _status: { not_equals: 'published' } }],
})

const changeAccess =
  (staff: Access): Access =>
  async (args) => {
    const { req, id, data } = args
    if (!req.user) return false
    if (!isDemo(req.user)) return staff(args)
    // Asking to publish (this also hides the Publish button in the admin for the demo account).
    if (data?._status === 'published') return false
    // No id (bulk change or the admin's permission check): limit to the demo's own drafts.
    if (id === undefined || id === null) return demoOwnDrafts(req.user.id)
    const doc = await req.payload.findByID({
      collection: 'articles',
      id,
      depth: 0,
      overrideAccess: true,
      req,
      disableErrors: true,
    })
    return Boolean(
      doc && String(idOf(doc.createdBy)) === String(req.user.id) && doc._status !== 'published',
    )
  }

export const Articles: CollectionConfig = {
  slug: 'articles',
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'category', 'author', '_status', 'publishedAt'],
    livePreview: {
      url: ({ data }) => `${siteUrl()}/api/preview?slug=${data?.slug || ''}`,
    },
    preview: (data) => `${siteUrl()}/api/preview?slug=${(data as { slug?: string })?.slug || ''}`,
  },
  versions: {
    drafts: { autosave: { interval: 800 }, schedulePublish: false },
    maxPerDoc: 20,
  },
  access: {
    // Visitors only ever see published stories; signed-in editors see drafts.
    // The demo account sees published stories plus its own drafts.
    read: ({ req }): boolean | Where => {
      if (!req.user) return { _status: { equals: 'published' } }
      if (isDemo(req.user))
        return {
          or: [{ _status: { equals: 'published' } }, { createdBy: { equals: req.user.id } }],
        }
      return true
    },
    readVersions: ({ req }) => {
      if (!req.user) return false
      if (isDemo(req.user)) return { 'version.createdBy': { equals: req.user.id } }
      return true
    },
    create: ({ req, data }) => {
      if (!req.user) return false
      if (isDemo(req.user)) return data?._status !== 'published'
      return true
    },
    update: changeAccess(({ req }) => Boolean(req.user)),
    delete: changeAccess(({ req }) => ['editor-in-chief', 'editor'].includes(req.user?.role || '')),
  },
  hooks: {
    beforeChange: [
      ({ data, req }) => {
        // Server-side guard: whatever the request says, the demo account never publishes.
        if (isDemo(req.user) && data?._status === 'published') {
          throw new Forbidden(req.t)
        }
        return data
      },
      ({ data }) => {
        const words = lexicalToPlain(data?.content).split(/\s+/).filter(Boolean).length
        return { ...data, readMinutes: readMinutesFor(words) }
      },
    ],
    afterChange: [revalidateSite],
    afterDelete: [revalidateSite],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField('title'),
    { name: 'dek', label: 'Standfirst', type: 'textarea', required: true, maxLength: 240 },
    {
      type: 'row',
      fields: [
        { name: 'category', type: 'relationship', relationTo: 'categories', required: true },
        { name: 'author', type: 'relationship', relationTo: 'authors', required: true },
      ],
    },
    {
      name: 'cover',
      type: 'group',
      fields: [
        {
          name: 'style',
          type: 'select',
          defaultValue: 'tide',
          options: [
            { label: 'Tide (waves)', value: 'tide' },
            { label: 'Circuit (grid)', value: 'circuit' },
            { label: 'Sun (rings)', value: 'sun' },
            { label: 'Bloom (shapes)', value: 'bloom' },
          ],
          admin: {
            description:
              'Generated cover art, coloured by the category. Used when no image is uploaded.',
          },
        },
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          admin: {
            condition: () => Boolean(process.env.NEXT_PUBLIC_UPLOADS_ENABLED === 'true'),
            description: 'Optional photo; replaces the generated art.',
          },
        },
      ],
    },
    { name: 'content', type: 'richText', required: true },
    { name: 'tags', type: 'text', hasMany: true },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Lead story on the home page (the newest featured story wins).',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
      hooks: {
        beforeChange: [
          ({ value, siblingData }) =>
            siblingData?._status === 'published' && !value ? new Date().toISOString() : value,
        ],
      },
    },
    {
      name: 'createdBy',
      label: 'Started by',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', readOnly: true },
      // Set once by the server from the signed-in user; it can't be changed through the API.
      hooks: {
        beforeChange: [
          ({ operation, req, originalDoc }) =>
            operation === 'create'
              ? (req.user?.id ?? null)
              : (idOf(originalDoc?.createdBy) ?? null),
        ],
      },
    },
    { name: 'readMinutes', type: 'number', admin: { position: 'sidebar', readOnly: true } },
    {
      name: 'views',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
