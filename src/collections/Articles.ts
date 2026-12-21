import type { CollectionConfig } from 'payload'
import { slugField, revalidateSite } from '../lib/fields'
import { lexicalToPlain, readMinutesFor } from '../lib/text'

const siteUrl = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'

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
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => ['editor-in-chief', 'editor'].includes(req.user?.role || ''),
  },
  hooks: {
    beforeChange: [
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
          admin: { description: 'Generated cover art, coloured by the category. Used when no image is uploaded.' },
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
      admin: { position: 'sidebar', description: 'Lead story on the home page (the newest featured story wins).' },
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
      hooks: {
        beforeChange: [({ value, siblingData }) => (siblingData?._status === 'published' && !value ? new Date().toISOString() : value)],
      },
    },
    { name: 'readMinutes', type: 'number', admin: { position: 'sidebar', readOnly: true } },
    { name: 'views', type: 'number', defaultValue: 0, admin: { position: 'sidebar', readOnly: true } },
  ],
}
