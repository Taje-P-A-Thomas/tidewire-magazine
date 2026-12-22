# Tidewire — headless CMS magazine (concept)

**Tidewire** is a fictional Caribbean tech and culture magazine built by **Taje Thomas** to show a headless CMS with a fully custom front end. The magazine, its writers and every company in its stories are made up.

## What it shows

- **Headless CMS, self-hosted.** Payload CMS 3 runs inside the same Next.js app. Editors work at `/admin`; the public site reads content through Payload's Local API, and the same content is available over REST (`/api/articles`) and GraphQL (`/api/graphql`).
- **Editorial workflow.** Drafts with autosave, version history (20 per story), roles (editor-in-chief, editor, writer) enforced by access control, and visitors only ever see published stories.
- **Live preview.** Editors see the real article page update as they type, on phone and laptop sizes, through Next.js draft mode.
- **Instant publishing on a cached site.** Pages are statically generated and revalidated on demand: publishing in the CMS refreshes the public pages within seconds.
- **Generated cover art.** Every story gets a unique SVG cover drawn from its slug and coloured by its section, so the magazine looks finished with no photo library. Editors can also upload a real cover photo, stored in Vercel Blob (on in the live demo).
- **Reader features.** Breaking ticker, lead story, section pages, writer pages, search, "Most read" from a real view counter, reading progress bar, drop caps and pull quotes, share button, dark mode, **save for later** (a reading list kept in the browser, at `/saved`) and **listen** (the story read aloud with the browser's own speech voice, with pause and resume). Sample stories are full features of one to three minutes each.
- **Accessible and fast.** Section colours are darkened for text so every label passes WCAG AA in light and dark mode, headings are in order, tap targets are at least 24px, and the colour-scheme hint Payload adds is limited to the admin so readers' first visit loads once (Lighthouse: 95–97 mobile, 100 desktop, 100 accessibility).
- **Safe public demo.** Editor sign-up is closed unless the email is listed in `EDITOR_EMAILS`, so nobody can claim the admin first.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Payload CMS 3 · Lexical rich text · PostgreSQL (Neon) · Drizzle (via Payload) · Vercel

## Architecture

```
Editors ──> /admin (Payload admin UI) ─┐
                                        ├─> Payload (collections, access control, hooks) ─> PostgreSQL on Neon
Readers ──> Next.js pages (ISR) ───────┘           │
                                                   └─ afterChange hook ─> revalidatePath → fresh pages
```

Collections: Articles (drafts + versions), Categories, Authors, Media, Users. Global: Site settings (tagline, ticker, newsletter copy).
On first start an empty database is migrated (checked-in migration) and filled with sample stories.

## Run it

```bash
cp .env.example .env    # fill in DATABASE_URL and PAYLOAD_SECRET
npm install
npm run dev             # site on :3000, CMS at /admin
```
