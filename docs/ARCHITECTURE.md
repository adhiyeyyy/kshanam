# Application architecture

## System and boundaries

One Next.js application using TypeScript and Tailwind CSS, deployed on Vercel. Supabase supplies PostgreSQL and Storage; existing Auth-owned profile identities remain a database provisioning contract. No FastAPI or separate services in V1. Pin supported dependency versions when implementation starts.

| Surface | Routes | Access/rendering |
|---|---|---|
| Marketing | `/`, `/templates` | Public, cacheable; catalog reads only published template metadata. |
| Demo | `/templates/[templateId]` | Full live renderer using separate fictional fixtures; visible WhatsApp enquiry CTA. Unknown/retired IDs show an intentional unavailable state. |
| Invitation | `/invite/[slug]` | Public sanitized published snapshot; unavailable invitations return generic 404/noindex. |
| Operations | `/admin`, `/admin/invitations`, `/admin/invitations/new`, `/admin/invitations/[id]` | Private admin-surface server-rendered screens and mutations; no-store. |
| Preview | `/admin/invitations/[id]/preview` | Private admin-surface draft renderer, no-store/noindex; never a public token link in V1. |
| Template inventory | `/admin/templates` | Read-only manifest/version/availability inventory; no template-code editor. |
| Guest write | `POST /api/invitations/[slug]/rsvp` | Separate validated, rate-limited write endpoint; no public response listing. |

Route groups separate public and admin layouts without changing URLs. Shared domain services own validation/publishing; templates cannot access the database. Public DTOs exclude customer contacts, payment notes, admin identities and guest responses.

## Data and rendering

### Public/private surface boundary

One codebase has separate deployments: `kshanam.in` uses `KSHANAM_SURFACE=public`; a separate internal admin deployment/subdomain uses `KSHANAM_SURFACE=admin`. Missing or invalid values fail closed to public mode. Public marketing routes remain available in both modes; public navigation contains no admin links. Public invitation database loading/publishing is not implemented.

`proxy.ts` matches `/admin/:path*` and returns 404 in public mode, with private/no-store and noindex headers. The root admin layout repeats `requireAdminSurface()`, and every draft data/action boundary independently checks it before accessing Supabase. The retained `(protected)` route group is organizational only. There is no app login, signup, logout, cookie session refresh or Supabase Auth route gate; `/admin/login` has been removed. The surface variable does not authenticate a person.

Before production, the entire admin deployment and origin must be behind Tailscale, Cloudflare Access or an equivalent private access gateway. It must not be exposed openly on the public internet. Deny alternate-hostname/direct-origin bypass. Gateway access is the operator authorization boundary; Next.js Server Action origin checks remain enabled.

Admin form → server surface guard → normalized draft rows → allowlisted renderer projection → private preview. Future publishing and guest reads remain separate implementation phases.

### Implemented Phase 6A draft authoring

`/admin/invitations` lists 50 records per page; `/new` creates an invitation root/draft without customer records and `[id]` edits an active draft. Private operators manage all invitations using a server-configured actor. Every read/save in `lib/invitations/drafts.ts` independently calls `requireAdminSurface()`; service credentials stay in that server-only module. No browser table access or RLS policy was added.

`KSHANAM_ADMIN_ACTOR_ID` supplies a trusted server-configured UUID, never a browser claim. Provision its Auth identity and matching active admin profile through trusted administration because the unchanged profile foreign key requires it; the app does not sign this identity in. All operations share this database attribution identity. Three service-role-only, security-invoker RPCs perform list/read/transactional save and independently recheck active admin membership. Saves lock the root/version, compare the submitted edit counter and increment it; stale edits return a reload message. Slugs and template pins stay fixed after creation. Code-owned Ivory v1 metadata is registered on the first authorized save, without customer seeds or template release. Richer unsupported drafts are refused rather than discarded; published rows/pointers remain untouched.

V1 stores only invitation-production data; WhatsApp handles contacts, communication, enquiries and payment discussions. Customer CRM and payment workflows are deferred. The historical customer FK is nullable; legacy links and private tables are preserved. RPCs neither join nor mutate customers, return no contacts, and list records by version title with slug fallback. The forward migration passed local validation before application to `kshanam-dev`; real remote customer-free create/list/read/edit and conflict checks passed, with historical customer rows and links unchanged. All 21 tables retain RLS and closed browser grants.

`authoring.ts` validates bounded fields, section registry rules, exact template identity, Google Maps URLs and timezone-aware event instants. `mapping.ts` is a pure allowlisted normalized-draft → validated public-render projection; customer contacts, notes and operational/admin fields never enter it. The editor uses controlled inputs, pending/unsaved/error states and save redirects. Templates remain independent of the database.

Native PostgreSQL migration/rollback tests and pure domain tests cover persistence, conflicts, access denial and projection privacy. RPC argument/result SDK types are generated from the migrated native database; full table types remain deferred because this service uses RPCs only. Real Supabase/PostgREST browser CRUD remains an integration gate; no demo accounts are provided.

### Implemented Phase 6B private draft preview

`/admin/invitations/[id]/preview` reads the last saved active draft through `getDraftPreview()` and the same private RPC loader as the editor. The loader verifies `requireAdminSurface()` before validating IDs or accessing Supabase; the RPC independently rechecks membership. The inherited dynamic admin layout and Proxy keep responses private/no-store and metadata sets noindex/nofollow.

The existing `draftToRenderModel()` mapper allowlists normalized content and validates the public Zod projection through `prepareInvitation()`. Only that projection and the stored exact template pin reach `InvitationRenderer`, which resolves `ivory-botanical@1` to the real Ivory Botanical component. Customer/contact, payment, operations, counters and admin fields are excluded. Preview performs no writes, publication or template-version mutations.

Separate private navigation displays Draft Preview and Back to editor outside the invitation. The editor offers Preview saved draft only after save, hides it while dirty/pending, and disables prefetch so navigation reads current saved data. Missing invitations/no active draft show an unavailable 404; malformed data and unsupported pins show a generic review message. Surface denials propagate, and database details are not displayed.

Focused tests cover surface denial before database access, admin mode without an app session, the exact renderer, current saved copy, privacy and invalid/missing data. Rollback SQL tests verify that a stale save returns `40001` and leaves the winning draft unchanged. Real saved-draft browser integration remains pending secure server-secret and actor provisioning; no real CRUD result is claimed.

Catalog demos and real invitations use the same renderer, with fixtures kept outside template definitions. Public HTML includes meaningful content before JavaScript. Metadata and social images derive only from the same published revision. Public invitations default to noindex for privacy; social sharing remains supported. A public URL is not a secret link or access-control mechanism.

### Phase 6C development integration — complete

The confirmed development-only `kshanam-dev` project (`fslkrjddxljrzhlaskoj`) is provisioned in the personal `upload` organization, Mumbai region. All three committed migrations were applied to an empty database; remote recorded SQL matches Git exactly. MCP assigned its own migration timestamps; README records the mapping, and repository migrations/history are not rewritten.

Remote inspection confirms all 21 application tables have RLS enabled, no anonymous read/insert grants and no authenticated read grants. Admin RPCs remain service-role-only, security-invoker functions. Requests using the actual public key cannot read/write customers or invoke the admin-list RPC. Advisors report only the intentional RLS-without-policies informational findings; no permissive policies were added.

The ignored local environment has the development URL/public key, admin surface and trusted active actor. The minimal development Auth identity has no email, password or login credentials; its matching profile supplies server attribution without signup/login. Secure server-secret configuration remains pending. The project's Auth API was previously observed with signups enabled; disabling unused registration/providers remains unverified.

On 2026-10-02, real service-role SQL calls verified create/list/read/edit for the retained fictional `DEV TEST - Phase 6C` record. A stale save returned `40001` and left the winning draft unchanged. Remote normalized data passed the mapper, Zod render model, exact `ivory-botanical@1` renderer and contact/privacy exclusion checks. The missing server key still blocks app PostgREST/browser CRUD, restart persistence, mobile/desktop preview and two-tab conflict verification; Phase 6C is not complete. No published data was created or changed. All 21 tables retain RLS and closed client grants; anonymous customer reads/writes and all three draft RPC requests were denied. Public production routes returned 200 for marketing and private/no-store 404 for admin/list/preview, with no public admin navigation. Native-generated draft RPC types remain in use because their nullable creation arguments match the existing SQL contract.

The 2026-10-02 stale-save follow-up supersedes the browser/server-secret pending statements above: configured development credentials now support real browser create/list/reload/restart/edit and private preview. Two-tab verification returns a conflict in 284 ms (server action 128 ms), re-enables controls, preserves stale form values and leaves the winning database value unchanged. A native Reload latest link explicitly replaces the stale form only when selected. Preview passes at 390×844 and 1440px with correct saved content, live countdown and no horizontal overflow; blank Maps URLs and Back to editor work.

The delay was PostgREST 14.18's server-side retry loop on intentional `40001`, not an unresolved action or SDK POST retry. A narrow service-role-only HTTP adapter translates that exact conflict to `PT409`; the original SQL save function remains unchanged. The service maps both codes to a safe message, the action returns typed validation/conflict/server errors, and React's existing `useActionState` clears pending when the result arrives. Successful saves retain their redirect outside the handled error path. Public-surface denials remain outside the action's handled result. This follow-up implements no publishing.

Final Phase 6C verification on 2026-10-02 supersedes the historical pending statements above. Production-mode servers against `kshanam-dev` returned 200 for public marketing and 404 for admin/list/new/existing editor/preview, without public admin navigation. Admin browser create/list/edit/reload and mobile/desktop preview passed without app login. A repeated two-tab conflict completed in 502 ms with visible accessible recovery, enabled controls, retained stale values and the unchanged winning draft. All 21 tables retain RLS; rollback-only anonymous checks denied 84 table operations and all four draft RPCs, with representative public-key HTTP denials verified separately. A real form/header actor-spoof request used only the configured server actor. Live mapper privacy checks passed; 15 client artifacts, tested HTML and server logs contained no server secret. All 18 application tests across six files (including the two `test:save` tests), database tests, lint, typecheck and production build passed. Phase 6C is complete; Phase 6D may begin in a separate requested task. External access protection and unused Auth registration/provider hardening remain production launch requirements.

## Publishing and caching

1. Recheck admin membership, draft revision counter and template availability; validate required sections, data and ready media.
2. In one database transaction, lock the invitation, clone draft and children into an immutable revision, set its pinned template version, change the live pointer, and insert audit/cache-invalidation records.
3. Commit before returning success. Retry invalidation independently using the durable outbox; a publish request has an idempotency key to prevent duplicate revisions.

For V1, resolve slug, availability and live pointer through a lightweight **uncached server read** on each invitation request. Cache the immutable published projection by revision ID; aggressively cache immutable media on the CDN. This deliberately keeps invitation HTML dynamic while avoiding expensive repeat content queries and stale publication pointers. Database failure returns a controlled error rather than falling back to an unpublished page. Marketing/demo pages may use static rendering and revalidation.

No-store applies to previews, admin responses and RSVP writes. Unpublish affects subsequent requests; already-open pages and downloaded assets cannot be recalled. Public-page full CDN caching is a later measured optimization requiring explicit withdrawal semantics. Rate limiting must use a shared durable store/provider, not process memory; choose the implementation before RSVP launch.

## Storage and security

- External private access authorizes operators. Provision the server actor manually; RPCs recheck its active admin profile. Disable public registration. Never trust browser actor IDs, UI hiding or user-editable metadata.
- RLS defaults to deny. Anonymous clients cannot read base invitation, customer, payment or RSVP tables. Server-only public loaders return allowlisted projections. Service-role credentials never reach browsers; narrowly scoped database functions must enforce authorization and safe search paths.
- Draft uploads are private, owner-authorized and size/type validated. Verify actual media type, strip image metadata, reject executable/SVG/HTML uploads, and generate bounded image variants. Keep audio licensed and optional.
- Publish copies only approved media derivatives into immutable public object keys. Finish storage preparation before the database transaction; reference only ready objects. Failed publishes leave collectible unreferenced objects, never partially live pages.
- Protect admin mutations against cross-site requests. Validate URLs/text, escape output, constrain map links, bound field lengths and reject arbitrary HTML. RSVP uses live publication checks, request limits, minimal personal data and non-enumerable responses.

## Deployment

`kshanam.in` is the public customer deployment (`public`). A separate internal admin deployment/subdomain (`admin`) requires external private access protection before production, including its origin; no in-app login screen exists. Keep server database credentials only on the admin deployment. Separate development/preview and production Supabase projects, secrets and storage. Version SQL migrations in the repository; apply forward-compatible migrations before application rollout. Never connect preview deployments to production customer data. Keep old template renderers/assets during deployment and rollback. Add publish/error logs without PII, health checks, database backups with restore rehearsal, and reference-aware media cleanup. Measure representative mobile performance and traffic before promising capacity. No cloud resources are created during Phase 1.
