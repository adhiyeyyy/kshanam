# Kshanam

Phase 6B private preview with Phase 6C development integration in progress. Product and architecture contracts are in `docs/`.

Use Node.js 24 LTS and npm. Run `npm ci`, then `npm run dev`. Validation: `npm run lint`, `npm run typecheck`, `npm run test:env`, `npm run test:surface`, `npm run test:templates`, `npm run test:drafts`, `npm run test:preview`, `npm run test:save`, `sh supabase/tests/run-local.sh`, `npm run build`.

`typescript-eslint` is overridden to 8.70.0 because the registry's 8.71.0 release referenced an unavailable plugin at setup time. ESLint 9 is deprecated upstream but retained because Next's React lint plugin currently excludes ESLint 10 from its peer range. Reassess both during dependency updates.

## Public and private deployments

`kshanam.in` is the public customer website. Use `KSHANAM_SURFACE=public` (the default, including missing/invalid values); all `/admin` routes return 404. Public navigation has no admin links.

A separate internal admin deployment/subdomain uses `KSHANAM_SURFACE=admin`. It has no signup, in-app login, logout or customer authentication. **Do not expose this deployment openly on the internet at launch.** Before production, protect the entire deployment and its origin with Tailscale, Cloudflare Access or an equivalent private network/access gateway. Prevent bypass through alternate hostnames or direct origin access. The surface variable selects a deployment; it does not authenticate people.

Local public development: `npm run dev`. Local admin development: `KSHANAM_SURFACE=admin npm run dev -- --hostname 127.0.0.1`. Copy `.env.example` to ignored `.env.local` and configure database access only when using drafts. Keep service secrets out of the public deployment.

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are browser-safe. `SUPABASE_SECRET_KEY` and `KSHANAM_ADMIN_ACTOR_ID` are server-only; never prefix either with `NEXT_PUBLIC_`. No credentials or accounts are included.

Every draft read/save checks the admin surface independently of Proxy/layout checks. Existing service-role-only RPCs still require an active `profiles` row with `role = 'admin'`. Set `KSHANAM_ADMIN_ACTOR_ID` to that preprovisioned UUID through trusted server configuration, never browser input. Because the unchanged schema references `auth.users`, provisioning still needs an Auth identity and matching profile; the app never logs that identity in. All operations use this configured actor for database attribution; the external gateway controls operator access. Deactivating the profile prevents RPC access. Server Actions retain Next.js origin checks. RLS/grants stay closed to browser clients.

## Development Supabase setup

The development-only project is `kshanam-dev` (`fslkrjddxljrzhlaskoj`), in the personal `upload` organization and Mumbai region. Never use it for production or real customer data. The ignored local environment contains the URL/public key, admin surface and a trusted active admin actor. The server secret remains to be configured securely. The development actor has a minimal Auth identity without email, password or login credentials; no signup/login is used. Keep secrets and any provisioning credentials outside chat and Git. Disable public Supabase signups, anonymous sign-ins and unused providers through trusted project administration; no application signup flow exists.

The three committed SQL migrations were applied through Supabase MCP to an empty database and their recorded SQL was verified against Git byte-for-byte. MCP assigned remote versions `20261001180906` (database_foundation), `20261001180913` (integrity_and_access), and `20261001180922` (admin_draft_authoring). The forward V1 migration `20261001194538_optional_customer_linkage.sql` was applied remotely as `20261001194915` (optional_customer_linkage). The conflict HTTP adapter `20261002174209_draft_save_http_conflict.sql` was applied as `20261002174526` (draft_save_http_conflict). Apply this adapter before running the updated draft save service. Repository filenames remain unchanged. Inspect this name/content mapping before future migrations; do not blindly run CLI `db push`, reset the database, or force migration-history repair because the timestamps differ.

On 2026-10-02, service-role SQL calls against the real development database verified create/list/read/edit and stale-save rejection (`40001`, winning data unchanged). The retained record is `DEV TEST - Phase 6C`, slug `dev-test-phase6c-20261002`. Its normalized data passes the mapper, Zod validation, exact Ivory v1 renderer and privacy checks. This does **not** verify the app's PostgREST/browser workflow: server-secret configuration, browser create/reload/edit, mobile/desktop private preview and two-tab conflict remain required gates. Public production route checks pass: `/` and `/templates` return 200 without admin navigation, and admin/list/preview routes return private/no-store 404s. Remote RLS remains enabled on all 21 tables; anonymous customer reads/writes and all three draft RPC calls return permission denial. Publishing is not implemented. Draft RPCs retain the existing native-generated `draft-database.generated.ts`, which represents nullable create arguments correctly. The subsequent V1 simplification makes customer linkage optional while retaining historical data. Real remote SQL create/list/read/edit/conflict also passed without creating customers; existing customer rows and links were unchanged. New draft create/list/read/edit uses invitation-production data only; CRM and payment workflows are deferred to WhatsApp/outside V1.

Source uses root-level `app/`, `components/`, `lib/`, and `types/`, rather than the planned `src/` paths in Phase 1. Empty reserved directories are intentionally untracked by Git: `components/{ui,invitation,admin}`, `lib/validation`, `types`, and `public`. Create modules there only when needed. Local research in `work/` and `outputs/` is preserved but ignored.

Setup references: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Tailwind CSS](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [Supabase](https://supabase.com/docs).
