# Wedding Invitations

Phase 2A repository foundation. Product and architecture contracts are in `docs/`.

Use Node.js 24 LTS and npm. Run `npm ci`, then `npm run dev`. Validation: `npm run lint`, `npm run typecheck`, `npm run test:env`, `npm run build`.

`typescript-eslint` is overridden to 8.70.0 because the registry's 8.71.0 release referenced an unavailable plugin at setup time. ESLint 9 is deprecated upstream but retained because Next's React lint plugin currently excludes ESLint 10 from its peer range. Reassess both during dependency updates.

The six route shells work without environment variables. Admin pages contain no data and are **not authenticated yet**. Supabase clients validate configuration only when called; no route calls them. Set the names from `.env.example` in a local ignored environment file when Supabase work begins. `SUPABASE_SECRET_KEY` is server-only and must never have a `NEXT_PUBLIC_` prefix. No credentials are included.

The server client is request-scoped. Cookie-writing operations require a Server Action or Route Handler. Add authenticated session refresh and membership authorization in the admin-auth phase before exposing operational data.

Source uses root-level `app/`, `components/`, `lib/`, and `types/`, rather than the planned `src/` paths in Phase 1. Empty reserved directories are intentionally untracked by Git: `components/{ui,invitation,admin}`, `lib/validation`, `types`, and `public`. Create modules there only when needed. Local research in `work/` and `outputs/` is preserved but ignored.

Setup references: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Tailwind CSS](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client).
