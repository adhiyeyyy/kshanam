# Kshanam

Phase 6C development integration and security verification are complete. Publishing is not implemented. Product and architecture contracts are in `docs/`.

Use Node.js 24 LTS and npm. Run `npm ci`, then `npm run dev`. Validation: `npm run lint`, `npm run typecheck`, `npm run test:env`, `npm run test:surface`, `npm run test:templates`, `npm run test:drafts`, `npm run test:preview`, `npm run test:save`, `sh supabase/tests/run-local.sh`, `npm run build`.

`typescript-eslint` is overridden to 8.70.0 because the registry's 8.71.0 release referenced an unavailable plugin at setup time. ESLint 9 is deprecated upstream but retained because Next's React lint plugin currently excludes ESLint 10 from its peer range. Reassess both during dependency updates.

## Public and private deployments

`kshanam.in` is the public customer website. Use `KSHANAM_SURFACE=public` (the default, including missing/invalid values); all `/admin` routes return 404. Public navigation has no admin links.

A separate internal admin deployment/subdomain uses `KSHANAM_SURFACE=admin`. It has no signup, in-app login, logout or customer authentication. **Do not expose this deployment openly on the internet at launch.** Before production, protect the entire deployment and its origin with Tailscale, Cloudflare Access or an equivalent private network/access gateway. Prevent bypass through alternate hostnames or direct origin access. The surface variable selects a deployment; it does not authenticate people.

Local public development: `npm run dev`. Local admin development: `KSHANAM_SURFACE=admin npm run dev -- --hostname 127.0.0.1`. Copy `.env.example` to ignored `.env.local` and configure database access for draft administration and published invitation loading. Keep service secrets server-only on both deployments.

`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are browser-safe. `SUPABASE_SECRET_KEY` and `KSHANAM_ADMIN_ACTOR_ID` are server-only; never prefix either with `NEXT_PUBLIC_`. No credentials or accounts are included.

Every draft read/save checks the admin surface independently of Proxy/layout checks. Existing service-role-only RPCs still require an active `profiles` row with `role = 'admin'`. Set `KSHANAM_ADMIN_ACTOR_ID` to that preprovisioned UUID through trusted server configuration, never browser input. Because the unchanged schema references `auth.users`, provisioning still needs an Auth identity and matching profile; the app never logs that identity in. All operations use this configured actor for database attribution; the external gateway controls operator access. Deactivating the profile prevents RPC access. Server Actions retain Next.js origin checks. RLS/grants stay closed to browser clients.

## Development Supabase setup

The development-only project is `kshanam-dev` (`fslkrjddxljrzhlaskoj`), in the personal `upload` organization and Mumbai region. Never use it for production or real customer data. The ignored local environment securely configures development database access, the admin surface and a trusted active admin actor. The development actor has a minimal Auth identity without email, password or login credentials; no signup/login is used. Keep secrets and any provisioning credentials outside chat and Git. Disable public Supabase signups, anonymous sign-ins and unused providers through trusted project administration before production; no application signup flow exists.

The three committed SQL migrations were applied through Supabase MCP to an empty database and their recorded SQL was verified against Git byte-for-byte. MCP assigned remote versions `20261001180906` (database_foundation), `20261001180913` (integrity_and_access), and `20261001180922` (admin_draft_authoring). The forward V1 migration `20261001194538_optional_customer_linkage.sql` was applied remotely as `20261001194915` (optional_customer_linkage). The conflict HTTP adapter `20261002174209_draft_save_http_conflict.sql` was applied as `20261002174526` (draft_save_http_conflict). Apply this adapter before running the updated draft save service. Repository filenames remain unchanged. Inspect this name/content mapping before future migrations; do not blindly run CLI `db push`, reset the database, or force migration-history repair because the timestamps differ.

On 2026-10-02, production-mode public/admin servers connected to `kshanam-dev` passed the Phase 6C checklist. Public `/` and `/templates` returned 200 without admin navigation; admin/list/new/existing editor/preview returned 404. Real browser create/list/edit/reload and saved preview passed, including 390px and desktop rendering. The two-tab stale save returned a visible conflict in 502 ms, re-enabled controls, preserved stale values and left the winning value unchanged; Reload latest recovered the winning draft. No in-app login exists; publishing is implemented in Phase 6D below.

All 21 tables retain RLS. Rollback-only remote checks denied all 84 anonymous table operations and all four draft RPCs; public-key HTTP checks also denied representative operational writes/reads and every draft RPC. A forged actor in a real form/header request was ignored in favor of server attribution. Live mapper checks excluded private/customer/operational fields. All 15 browser build artifacts, tested HTML responses and server logs contained no server secret. All 18 application tests in six files, database tests, lint, typecheck and production build passed. The earlier manual total of 16 omitted the two tests in `test:save`; package scripts are unchanged.

Draft RPCs retain native-generated `draft-database.generated.ts`, including nullable create arguments. Customer linkage is optional while historical data remains intact; new draft CRUD uses invitation-production data only. CRM and payment workflows remain outside V1. Phase 6D publishing is now complete; production external-access and Auth hardening remain launch requirements.

Source uses root-level `app/`, `components/`, `lib/`, and `types/`, rather than the planned `src/` paths in Phase 1. Empty reserved directories are intentionally untracked by Git: `components/{ui,invitation,admin}`, `lib/validation`, `types`, and `public`. Create modules there only when needed. Local research in `work/` and `outputs/` is preserved but ignored.

Setup references: [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Tailwind CSS](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [Supabase](https://supabase.com/docs).

### Phase 6D public published loader

Both admin and public **servers** need `SUPABASE_SECRET_KEY` for their own project. The public server uses it only to load the current published pointer and immutable renderer projection; it never reaches client bundles. Keep `KSHANAM_SURFACE=public` on the public deployment, with no admin navigation or admin route access. Keep the admin deployment behind its external private gateway. No production deployment is performed here.

Apply `20261002181455_immutable_invitation_publishing.sql` before running publishing. `kshanam-dev` records this identical SQL as MCP migration `20261002182320`. This releases the existing Ivory v1 pin and adds server-only publish/public-read RPCs without changing table RLS. Run `npm run test:publishing` and the existing application checks; `sh supabase/tests/run-local.sh` now also runs publish/history/full-rollback checks.

Phase 6D verification passed against the fictional `dev-test-phase6d-publishing-20261002` record: browser create/preview/publish, edit without live changes, and republish to the same slug. Revisions 1 and 2 remain published with the same Ivory v1 pin; revision 3 is a separate editable draft. The current pointer selects revision 2. Mobile 390×844 and desktop 1440px show correct event/venue/copy, working countdown and no overflow or admin controls. A two-editor publish conflict returns a clear publishing/reload message and enabled controls without losing the newer draft. Concurrent HTTP retries of revision 1 return its original result without moving revision 2's pointer.

All 20 application tests, all three native database suites, lint, typecheck and production build pass. Public/admin HTML checks pass for 14 routes, including real public invitation 200, missing/unpublished invitation 404 and public admin 404. All 15 client artifacts and tested HTML exclude server credentials/config/private renderer fields. Remote checks confirm RLS on all 21 tables, 42 anonymous/authenticated table-read denials, closed new RPC grants, security-invoker/empty-search-path functions and public-key RPC/table denial. Advisors retain intentional no-policy information and an existing Auth leaked-password-protection warning; unused Auth and external admin gateway hardening remain launch gates. No production deployment or load-capacity claim is made.
