// Test loader: TypeScript and the @/ path alias come from tsx (already a dev dependency), and the
// `server-only` guard (which throws outside a Next.js server bundle) resolves to an empty module.
import { register } from 'node:module'
import 'tsx'

register('./server-only-hook.mjs', import.meta.url)
