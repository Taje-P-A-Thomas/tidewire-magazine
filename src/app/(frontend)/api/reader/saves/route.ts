import { fail, handle, json, readBody, requireReader } from '@/lib/readers/http'
import { addSave, listSaves, mergeSaves, removeSave, validSlug } from '@/lib/readers/saves'
import { lookupStory } from '@/lib/readers/stories'

export const dynamic = 'force-dynamic'

/** The signed-in reader's saved stories, newest first. */
export async function GET(req: Request) {
  return handle(req, async () => {
    const reader = await requireReader(req)
    return json({ saves: await listSaves(reader.id) })
  })
}

/** `{ slug }` saves one story; `{ merge: [{ slug, savedAt }] }` brings this browser's list over. */
export async function POST(req: Request) {
  return handle(req, async () => {
    const reader = await requireReader(req)
    const b = await readBody(req)
    if (Array.isArray(b.merge)) {
      const added = await mergeSaves(
        reader,
        b.merge as { slug: unknown; savedAt?: unknown }[],
        lookupStory,
      )
      return json({ added, saves: await listSaves(reader.id) })
    }
    if (!validSlug(b.slug)) return fail('not_found', 404)
    if (!(await addSave(reader, b.slug, lookupStory))) return fail('not_found', 404)
    return json({ saves: await listSaves(reader.id) }, 201)
  })
}

/** `?slug=` removes one saved story. */
export async function DELETE(req: Request) {
  return handle(req, async () => {
    const reader = await requireReader(req)
    const slug = new URL(req.url).searchParams.get('slug')
    if (!validSlug(slug)) return fail('not_found', 404)
    await removeSave(reader, slug)
    return json({ saves: await listSaves(reader.id) })
  })
}
