// Shared role checks for access control. Every rule here runs on the server,
// so it holds for the admin UI, REST, GraphQL and the Local API alike.

type MaybeUser = { id?: number | string; role?: string | null } | null | undefined

export const DEMO_ROLE = 'demo'

export const isDemo = (user: MaybeUser) => user?.role === DEMO_ROLE

/** Signed in as a real newsroom member (not the demo account). */
export const isStaff = (user: MaybeUser) => Boolean(user && !isDemo(user))

export const hasRole = (user: MaybeUser, roles: string[]) =>
  Boolean(user && roles.includes(user.role || ''))

/** Addresses allowed to hold a newsroom account without being invited by the editor-in-chief (EDITOR_EMAILS, comma separated). */
export const allowedEditorEmails = () =>
  (process.env.EDITOR_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
