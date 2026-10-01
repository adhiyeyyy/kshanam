# Application architecture

## System and boundaries

One Next.js application using TypeScript and Tailwind CSS, deployed on Vercel. Supabase supplies PostgreSQL, admin Auth and Storage. No FastAPI or separate services in V1. Pin supported dependency versions when implementation starts.

| Surface | Routes | Access/rendering |
|---|---|---|
| Marketing | `/`, `/templates` | Public, cacheable; catalog reads only published template metadata. |
| Demo | `/templates/[templateId]` | Full live renderer using separate fictional fixtures; visible WhatsApp enquiry CTA. Unknown/retired IDs show an intentional unavailable state. |
| Invitation | `/invite/[slug]` | Public sanitized published snapshot; unavailable invitations return generic 404/noindex. |
| Login | `/admin/login` | Public login screen; successful authentication must also pass admin membership checks. |
| Operations | `/admin`, `/admin/invitations`, `/admin/invitations/new`, `/admin/invitations/[id]` | Authenticated server-rendered screens and authorized mutations; no-store. |
| Preview | `/admin/invitations/[id]/preview` | Authenticated draft renderer, no-store/noindex; never a public token link in V1. |
| Template inventory | `/admin/templates` | Read-only manifest/version/availability inventory; no template-code editor. |
| Guest write | `POST /api/invitations/[slug]/rsvp` | Separate validated, rate-limited write endpoint; no public response listing. |

Route groups separate public and admin layouts without changing URLs. Shared domain services own validation/publishing; templates cannot access the database. Public DTOs exclude customer contacts, payment notes, admin identities and guest responses.

## Data and rendering

### Implemented Phase 4 admin boundary

`proxy.ts` matches `/admin/:path*` and exempts only `/admin/login`. Each protected request uses Supabase SSR cookies, verifies the user with `auth.getUser()`, and performs an uncached lookup of that user's `profiles` row. Access requires `active = true` and `role = 'admin'`; the existing `operator` role is not granted admin access in V1. No browser metadata or form field can confer membership.

`lib/auth/profile.ts` alone creates the server-only privileged client for the four-field membership lookup. This keeps existing RLS and client grants closed; it is not a general-purpose privileged query API. Auth/profile/configuration failures deny access. The protected route-group layout and `requireAdmin()` repeat verification at the server-render boundary; React cache only deduplicates within one render. Future data loaders, Route Handlers and Server Actions must call `requireAdmin()` themselves, including actions invoked from otherwise public routes. Never authorize a mutation from a layout or Proxy result alone.

Login is a bounded, generic-error email/password Server Action; logout revokes the current session and clears its cookies. Denied logins also revoke/clear the session. During provider outages local cookies are still cleared; remote revocation cannot be guaranteed, so retained tokens may remain usable until expiry. Proxy preserves refreshed cookies on both downstream requests and responses, including redirects. All admin responses are private/no-store; public routes bypass Proxy. Redirect destinations are fixed local paths, and Server Actions retain Next.js origin checks. No signup, OAuth, customer authentication or password-reset UI exists.

Required configuration and manual provisioning are documented in README. No remote Auth project has been configured or tested. Focused mocked tests verify authorization and cookie forwarding; real login, refresh, revocation and provider rate-limit checks remain an integration gate.

Admin form → authorized server mutation → normalized draft rows → renderer projection → authenticated preview. Publish → immutable revision → live pointer → cache invalidation. Guest read → slug/status resolution → cached published projection → server-rendered invitation. Client islands handle countdown, gallery, music and RSVP only. Date/time use explicit event timezone; countdown targets an absolute instant.

### Implemented Phase 6A draft authoring

`/admin/invitations` lists 50 records per page; `/new` creates a customer/root/draft and `[id]` edits an active draft. Approved admins manage all invitations under the existing membership model. Every read/save in `lib/invitations/drafts.ts` independently calls `requireAdmin()`; service credentials stay in that server-only module. No browser table access or RLS policy was added.

Three service-role-only, security-invoker RPCs perform list/read/transactional save and independently recheck active admin membership. Saves lock the root/version, compare the submitted edit counter and increment it; stale edits return a reload message. Slugs and template pins stay fixed after creation. Code-owned Ivory v1 metadata is registered on the first authorized save, without customer seeds or template release. Richer unsupported drafts are refused rather than discarded; published rows/pointers remain untouched.

`authoring.ts` validates bounded fields, section registry rules, exact template identity, Google Maps URLs and timezone-aware event instants. `mapping.ts` is a pure allowlisted normalized-draft → validated public-render projection; customer contacts, notes and operational/admin fields never enter it. The editor uses controlled inputs, pending/unsaved/error states and save redirects. Templates remain independent of the database.

Native PostgreSQL migration/rollback tests and pure domain tests cover persistence, conflicts, access denial and projection privacy. RPC argument/result SDK types are generated from the migrated native database; full table types remain deferred because this service uses RPCs only. Real Supabase Auth/PostgREST browser CRUD remains an integration gate; no Auth bypass or demo accounts are provided.

### Implemented Phase 6B private draft preview

`/admin/invitations/[id]/preview` reads the last saved active draft through `getDraftPreview()` and the same private RPC loader as the editor. The loader verifies `requireAdmin()` before validating IDs or accessing Supabase; the RPC independently rechecks membership. The inherited dynamic admin layout and Proxy keep responses private/no-store and metadata sets noindex/nofollow.

The existing `draftToRenderModel()` mapper allowlists normalized content and validates the public Zod projection through `prepareInvitation()`. Only that projection and the stored exact template pin reach `InvitationRenderer`, which resolves `ivory-botanical@1` to the real Ivory Botanical component. Customer/contact, payment, operations, counters and admin fields are excluded. Preview performs no writes, publication or template-version mutations.

Separate private navigation displays Draft Preview and Back to editor outside the invitation. The editor offers Preview saved draft only after save, hides it while dirty/pending, and disables prefetch so navigation reads current saved data. Missing invitations/no active draft show an unavailable 404; malformed data and unsupported pins show a generic review message. Auth redirects propagate, and database details are not displayed.

Phase 6B local tests cover the authorized loader, exact renderer, current saved copy, privacy and invalid/missing data. Rollback SQL tests exercise two saves with the same prior counter: the first succeeds, the stale second returns `40001` and leaves the winning draft unchanged. On 2026-10-01 this workspace has no Supabase environment values, `.env.local` or linked project, so real login/approved-profile/CRUD/logout/revoked-access and authenticated mobile/desktop browser checks remain unverified. Production browser verification confirms unauthenticated preview redirects to login; HTTP checks confirm private/no-store headers and admin noindex. All 20 focused tests, local database tests, lint, typecheck and production build pass. No remote migration or resource change was attempted.

Catalog demos and real invitations use the same renderer, with fixtures kept outside template definitions. Public HTML includes meaningful content before JavaScript. Metadata and social images derive only from the same published revision. Public invitations default to noindex for privacy; social sharing remains supported. A public URL is not a secret link or access-control mechanism.

## Publishing and caching

1. Recheck admin membership, draft revision counter and template availability; validate required sections, data and ready media.
2. In one database transaction, lock the invitation, clone draft and children into an immutable revision, set its pinned template version, change the live pointer, and insert audit/cache-invalidation records.
3. Commit before returning success. Retry invalidation independently using the durable outbox; a publish request has an idempotency key to prevent duplicate revisions.

For V1, resolve slug, availability and live pointer through a lightweight **uncached server read** on each invitation request. Cache the immutable published projection by revision ID; aggressively cache immutable media on the CDN. This deliberately keeps invitation HTML dynamic while avoiding expensive repeat content queries and stale publication pointers. Database failure returns a controlled error rather than falling back to an unpublished page. Marketing/demo pages may use static rendering and revalidation.

No-store applies to previews, admin responses and RSVP writes. Unpublish affects subsequent requests; already-open pages and downloaded assets cannot be recalled. Public-page full CDN caching is a later measured optimization requiring explicit withdrawal semantics. Rate limiting must use a shared durable store/provider, not process memory; choose the implementation before RSVP launch.

## Storage and security

- Provision admins manually; disable public registration. Supabase Auth proves identity; an active database membership authorizes every admin read/write and database policy. Do not trust UI hiding or user-editable profile metadata.
- RLS defaults to deny. Anonymous clients cannot read base invitation, customer, payment or RSVP tables. Server-only public loaders return allowlisted projections. Service-role credentials never reach browsers; narrowly scoped database functions must enforce authorization and safe search paths.
- Draft uploads are private, owner-authorized and size/type validated. Verify actual media type, strip image metadata, reject executable/SVG/HTML uploads, and generate bounded image variants. Keep audio licensed and optional.
- Publish copies only approved media derivatives into immutable public object keys. Finish storage preparation before the database transaction; reference only ready objects. Failed publishes leave collectible unreferenced objects, never partially live pages.
- Protect admin mutations against cross-site requests. Validate URLs/text, escape output, constrain map links, bound field lengths and reject arbitrary HTML. RSVP uses live publication checks, request limits, minimal personal data and non-enumerable responses.

## Deployment

Separate development/preview and production Supabase projects, secrets and storage. Version SQL migrations in the repository; apply forward-compatible migrations before application rollout. Never connect preview deployments to production customer data. Keep old template renderers/assets during deployment and rollback. Add publish/error logs without PII, health checks, database backups with restore rehearsal, and reference-aware media cleanup. Measure representative mobile performance and traffic before promising capacity. No cloud resources are created during Phase 1.
