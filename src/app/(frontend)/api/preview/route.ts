import { draftMode, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { payload } from '@/lib/queries'

// Only signed-in editors can turn on preview (checked with their CMS session cookie).
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug') || ''
  const p = await payload()
  const { user } = await p.auth({ headers: await headers() })
  if (!user) return new Response('Sign in to the newsroom to preview drafts.', { status: 403 })
  if (!/^[a-z0-9-]+$/.test(slug))
    return new Response('Save the story with a title first.', { status: 400 })
  ;(await draftMode()).enable()
  redirect(`/articles/${slug}`)
}
