# Tidewire — headless CMS magazine (concept)

![CI](https://github.com/Taje-P-A-Thomas/tidewire-magazine/actions/workflows/ci.yml/badge.svg)

**Tidewire** is a fictional Caribbean tech and culture magazine built to show a headless CMS with a fully custom front end. The magazine, its writers and every company in its stories are made up. Designed and Developed by Tajé Pierre André Thomas.

**Live demo:** https://tidewire-magazine.vercel.app (the newsroom has a one-tap demo sign-in at /admin)

## Screenshots

From the live web version, December 2026.

| Home                                                                                      | Story page                                                              |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| ![Front page with the live ticker, lead story and top stories](docs/screenshots/home.jpg) | ![Story page with Listen, Save and Share](docs/screenshots/article.jpg) |
| Front page with the live ticker, lead story and top stories                               | Story page with Listen, Save and Share                                  |

| Account                                                                                     |
| ------------------------------------------------------------------------------------------- |
| ![Reader account (demo): synced saves and newsletter choices](docs/screenshots/account.jpg) |
| Reader account (demo): synced saves and newsletter choices                                  |

## What it shows

- **Headless CMS, self-hosted.** Payload CMS 3 runs inside the same Next.js app. Editors work at `/admin`; the public site reads content through Payload's Local API, and the same content is available over REST (`/api/articles`) and GraphQL (`/api/graphql`).
- **Editorial workflow.** Drafts with autosave, version history (20 per story), roles (editor-in-chief, editor, writer) enforced by access control, and visitors only ever see published stories.
- **Live preview.** Editors see the real article page update as they type, on phone and laptop sizes, through Next.js draft mode.
- **Instant publishing on a cached site.** Pages are statically generated and revalidated on demand: publishing in the CMS refreshes the public pages within seconds.
- **Generated cover art.** Every story gets a unique SVG cover drawn from its slug and coloured by its section, so the magazine looks finished with no photo library. Editors can also upload a real cover photo, stored in Vercel Blob (on in the live demo).
- **Reader features.** Breaking ticker, lead story, section pages, writer pages, full-text search (titles, standfirsts, tags and the story text, with the matching line highlighted), "Most read" from a real view counter, reading progress bar, drop caps and pull quotes, share button, dark mode, **save for later** (a reading list kept in the browser, at `/saved`) and **listen** (the story read aloud with the browser's own speech voice, with pause and resume). Sample stories are full features of one to three minutes each.
- **Reader accounts (optional).** Sign up with email and password, or one tap on "Try the demo reader account". **Save for later** then lives on the account, so the reading list follows the reader to any device (the stories saved in a browser before signing in are brought over, keeping when each was saved), and each saved story's title and section come from the CMS on the server, never from the browser. Readers pick their **newsletter** choices (on or off, weekly or daily, which sections) on `/account`, and can sign out or delete the account with everything on it. Signed out, everything still works in the browser as before.
- **A real newsletter sign-up.** The Friday Wire form stores the address and its choices (no account needed, 10 sign-ups per network per 10 minutes). It's a concept magazine, so nothing is ever emailed, and the form says so.
- **Newsroom at a glance.** The CMS dashboard shows published stories, drafts, total reads, reader accounts, newsletter sign-ups and saves, with the five most-read and most-saved stories.
- **RSS feed and sitemap.** `/feed.xml` (the 20 newest stories), `/sitemap.xml` (home, sections and stories) and `robots.txt`, all refreshed from the CMS.
- **Colour with a job.** One "wire blue" (`#045e88`, 7.1:1 with white) is the main action (subscribe, sign in, save my choices, a saved story); green says saved or done, amber needs a look, red is only for errors and deleting, and ink and paper stay the calm neutrals, in light and dark mode.
- **Accessible and fast.** Section colours are darkened for text so every label passes WCAG AA in light and dark mode, headings are in order, tap targets are at least 24px, and the colour-scheme hint Payload adds is limited to the admin so readers' first visit loads once (Lighthouse: 95–97 mobile, 100 desktop, 100 accessibility).
- **Safe public demo.** Editor sign-up is closed unless the email is listed in `EDITOR_EMAILS`, so nobody can claim the admin first.
- **One-tap demo newsroom.** "Try the demo newsroom" (on the `/admin` sign-in screen and in the site footer) signs a visitor in as a shared, read-only demo account, with no sign-up. The demo account can browse everything and write drafts of its own, but access control on every collection and global (enforced on the server for the admin, REST and GraphQL) stops it from publishing, editing or deleting published stories, uploading photos, seeing or editing other users, editing authors or sections, or changing site settings. Its drafts never reach the public site and are cleared after 24 hours. A banner in the admin says so.
- **Sign in with Google.** Invited editors (addresses in `EDITOR_EMAILS`) can sign in with Google: a small OAuth 2.0 / OpenID Connect authorization-code flow with PKCE, written with `fetch` and Node's `crypto` (no extra packages). The ID token's signature, issuer, audience, expiry, nonce and verified email are all checked. Anyone else is told the newsroom is invite-only and pointed to the demo. The button only appears once the Google keys are set.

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
Roles: editor-in-chief, editor, writer, and demo (read-only apart from its own drafts).

Readers are kept apart from the newsroom: their accounts live in their own Postgres schema, `reader`, which the app creates on first use and which Payload's migrations never touch.

```
Readers ──> /account, Save buttons, newsletter form ──> /api/reader/{auth,saves,newsletter,account}
                                                        └─ node-postgres ─> schema "reader" on the same Neon database
```

| Table (schema `reader`) | What it holds                                                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `accounts`              | Reader email, name, scrypt password hash (per-user salt), newsletter on/off, weekly or daily, sections; `demo` for the shared demo reader |
| `sessions`              | SHA-256 of each session token (the token itself is only in the reader's httpOnly `tw-reader` cookie), 30 days (demo 1 day)                |
| `attempts`              | Rate-limit log for sign-in (10 per 10 minutes per network), sign-up (5) and newsletter sign-ups (10), with the address hashed             |
| `saves`                 | Each reader's saved stories (slug, title, standfirst, section and colour from the CMS, when saved); 200 per reader, 20 for the demo       |
| `subscribers`           | Newsletter sign-ups from the form without an account                                                                                      |

| Route                                              | What it does                                                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `GET /api/reader/auth` · `POST`                    | Who's signed in · `signup`, `signin`, `demo`, `signout`                                                 |
| `GET /api/reader/saves` · `POST` · `DELETE ?slug=` | The reader's saves · save one (`{ slug }`) or bring this browser's list over (`{ merge }`) · remove one |
| `POST /api/reader/newsletter` · `GET`              | Sign up (signed out) or save the account's choices · read them                                          |
| `DELETE /api/reader/account`                       | Delete the account, its saves and sessions                                                              |

Every change must come from the site's own pages (the Origin is checked), errors are plain codes the pages turn into words, and with no database the routes answer 503 "offline" while saving keeps working in the browser.
On first start an empty database is migrated (checked-in migration) and filled with sample stories.

## Run it

```bash
cp .env.example .env    # fill in DATABASE_URL and PAYLOAD_SECRET
npm install
npm run dev             # site on :3000, CMS at /admin
```

The first editor account: open `/admin` and use "Invited editor? Create your account" with an address listed in `EDITOR_EMAILS` (or "Sign in with Google", below). That option disappears once the newsroom has a real editor; after that the editor-in-chief adds people under Users.

## Checks

`npm test` runs the unit tests (access rules, Google sign-in checks, search, slugs, reading time, sample content, RSS, reader passwords and cookies, the same-site check, the "offline" answer) with no database or network, plus the reader-account tests against a real PostgreSQL when `TEST_DATABASE_URL` is set (sign-up, sign-in, hashed sessions, rate limits, synced and private saves, the demo reader, newsletter choices). Without it those are skipped, not failed:

```bash
createdb tidewire_test
TEST_DATABASE_URL=postgres://postgres:pg@localhost:5432/tidewire_test npm test
```

`npm run lint`, `npm run format:check` and `npm run typecheck` check the code. GitHub Actions runs all four on every push to main and every pull request, with a PostgreSQL 16 service for the reader tests; Vercel runs the production build.

## Sign in with Google (optional)

The button stays hidden until these steps are done. Everything here is free.

1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create a project (for example "Tidewire").
2. **APIs & Services → OAuth consent screen** (on newer consoles: **Google Auth Platform → Branding / Audience**): choose **External**, app name **Tidewire**, your support email and developer contact email, then save. Under **Audience** (or **Test users**), either add your own Google address as a test user or press **Publish app**. Only the basic `openid`, `email` and `profile` scopes are used, so no verification review is needed.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, application type **Web application**, name "Tidewire newsroom".
4. Under **Authorized redirect URIs** add exactly:
   `https://tidewire-magazine.vercel.app/api/auth/google/callback`
   (for local testing you can also add `http://localhost:3000/api/auth/google/callback`).
5. Copy the **Client ID** and **Client secret**.
6. In Vercel: **Project → Settings → Environment Variables**, add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (Production), and make sure `NEXT_PUBLIC_SERVER_URL` is `https://tidewire-magazine.vercel.app` and your Gmail is in `EDITOR_EMAILS`.
7. Redeploy (Deployments → ⋯ → Redeploy). "Sign in with Google" now shows on `/admin`.

Only Google accounts whose verified email is in `EDITOR_EMAILS` can get in; the first sign-in creates the account.

## Licence

All rights reserved. Copyright (c) 2026 Tajé Pierre André Thomas. The code is published so people can read it; copying, modifying, distributing or using it needs his written permission. See [LICENSE](LICENSE).
