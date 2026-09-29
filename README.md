# Wedding Invitations

Phase 4 admin authentication boundary. Product and architecture contracts are in `docs/`.

Use Node.js 24 LTS and npm. Run `npm ci`, then `npm run dev`. Validation: `npm run lint`, `npm run typecheck`, `npm run test:env`, `npm run test:auth`, `npm run build`.

`typescript-eslint` is overridden to 8.70.0 because the registry's 8.71.0 release referenced an unavailable plugin at setup time. ESLint 9 is deprecated upstream but retained because Next's React lint plugin currently excludes ESLint 10 from its peer range. Reassess both during dependency updates.

Public pages and `/admin/login` build/render without credentials. Protected `/admin/*` routes fail closed to login until configured. Set the existing `.env.example` names in an ignored `.env.local` or deployment secrets: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are browser-safe; `SUPABASE_SECRET_KEY` is server-only and must never have a `NEXT_PUBLIC_` prefix. No credentials or accounts are included.

Supabase verifies identity on the server; approval requires the matching `profiles.id`, `active = true`, and `role = 'admin'`. Inactive, absent and operator profiles are denied. The privileged client is confined to the membership lookup; all browser table access remains denied by existing RLS/grants. Its minimal result is runtime-validated until generated database types are available. No broad table types or database migration were added for Auth.

The request-scoped SSR client refreshes sessions in Next.js 16 Proxy; read-only Server Components consume those refreshed cookies. Put future admin pages under `app/admin/(protected)/`. Proxy also covers future admin routes outside that group. Call `requireAdmin()` at every future data/action boundary; Proxy and layouts do not replace authorization inside mutations. Do not cache user/profile decisions across requests.

## Manual administrator provisioning (not performed)

1. In a separately authorized Supabase environment, apply repository migrations. Disable public signups, anonymous sign-ins and unused OAuth providers in Auth settings. Restrict project administration and configure provider login rate limits before exposure.
2. Through the trusted Supabase dashboard/Admin API, create a password-based Auth user after verifying the operator's identity and email ownership. Establish and deliver credentials securely outside this repository. This application has no invite-link callback or password-setup flow; do not assume a default invitation link completes onboarding here.
3. Through trusted database administration, insert the matching Auth UUID into `public.profiles` with the intended display name, `role = 'admin'` and `active = true`. Never accept these values from a registration form or editable Auth metadata. No credentials belong in this table.
4. Configure the three environment values, use HTTPS in production, and verify login/logout. Deactivate the profile to withdraw application access; revoke Auth sessions through trusted administration when needed.

Integration checks still required against real Supabase Auth: successful and rejected logins, expired/invalid cookies, refresh persistence across navigation, inactive membership, logout/revocation, disabled signup and rate limits. Unit tests mock the provider and do not establish these integration results. Logout always clears local cookies; a provider outage can prevent remote token revocation.

Source uses root-level `app/`, `components/`, `lib/`, and `types/`, rather than the planned `src/` paths in Phase 1. Empty reserved directories are intentionally untracked by Git: `components/{ui,invitation,admin}`, `lib/validation`, `types`, and `public`. Create modules there only when needed. Local research in `work/` and `outputs/` is preserved but ignored.

Setup references: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Tailwind CSS](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client).
