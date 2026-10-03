# Database contract

Phase 3 implementation: `supabase/migrations/20260928000100_database_foundation.sql` and `20260928000200_integrity_and_access.sql`. No remote resources, data seeds, Auth flow or publishing service were created.

All tables use UUID primary keys. Timestamps are `timestamptz`; money is positive integer minor units plus currency. Mutable rows have automatically maintained `updated_at`. Event instants have a PostgreSQL-recognized timezone name; versions also store locale/timezone. Contact normalization, full locale validation and template-specific publish validation belong to later application boundaries.

## Implemented tables

| Table | Identity and main relationships |
|---|---|
| `profiles` | `id` PK/FK → Auth users; display_name, inactive-by-default membership, admin/operator role. No automatic provisioning or policies. Replaces planned `admin_profiles`. |
| `customers` | Historical/deferred CRM table; unused by V1. UUID; name, optional phone/email/notes, created_by → profile. Shared household contacts are allowed. Private. |
| `templates` | UUID; unique immutable machine `code`, name/category/catalog state/order. Code replaces the planned text primary key. |
| `template_versions` | UUID; template FK, positive integer version and data-schema version, renderer key/checksum, draft/released state. UNIQUE(template_id, version). Released rows are immutable. |
| `invitations` | UUID; optional historical customer FK, unique immutable URL-safe slug, lifecycle, draft/live version pointers, creator and optional expiry. No wedding content. |
| `invitation_versions` | UUID; invitation FK, positive sequence, exact template-version FK, draft/published kind, locale/timezone, edit counter, messages, primary event key, creator and publication timestamp. |
| `invitation_sections` | UUID; version FK, stable logical section key/type, enabled/order/title override, variant and bounded presentation options. Replaces planned `sections`. |
| `people` | UUID; version FK, logical person key, flexible role, display name/family text/order. Replaces `couple_people`; no fixed gender or two-person database constraint. |
| `venues` | UUID; version FK, logical venue key, name/address, optional paired decimal coordinates/map URL/order. |
| `events` | UUID; version FK, logical event key/type/title, start/end/timezone, description/dress code/order; same-version venue FK. |
| `section_events` | UUID; same-version section/event composite FKs, unique association and per-section order. |
| `media_assets` | UUID; invitation FK; unique external source/public keys, kind/MIME/bytes/dimensions/duration/checksum/readiness. Metadata only; ready assets are immutable. |
| `section_media` | UUID; version-owned section, asset, role/order/alt text/caption/focal point. Composite FKs ensure asset and version belong to the same invitation. |
| `section_text_items` | UUID; same-version section FK, item key/order/heading/body/link. Structured optional section content, not arbitrary HTML. |
| `rsvp_settings` | UUID; unique version FK, enabled/deadline/max party size/consent copy. Content is frozen with publication. |
| `rsvps` | UUID; invitation FK, optional same-invitation published-version FK, unique per-invitation request ID, guest name/attendance/party size/message/consent timestamp. No guest contact collected. Replaces `rsvp_responses`. |
| `invitation_operations` | UUID; unique invitation FK; approval/payment/delivery states and dates, assigned profile, internal notes. Private; not automatic publication authorization. |
| `payments` | UUID; invitation FK; receipt/refund, amount/currency/method/reference/date/recording profile. Append-only manual ledger; no gateway. |
| `publish_requests` | UUID; invitation and same-invitation published-result FKs, unique invitation/idempotency key, actor. Append-only structure for a later service. |
| `audit_events` | UUID; optional invitation/actor, same-invitation target version, action/time and bounded metadata. Append-only. |
| `cache_outbox` | UUID; invitation/optional same-invitation version, action, attempts/schedule/completion. No worker in Phase 3. |

## Draft and publication integrity

The latest Phase 3 request refines the earlier snapshot wording in ARCHITECTURE: **create draft N, edit its rows, transition N to published, move the root live pointer, then create draft N+1 with copied children**. Both model descriptions preserve historical versions; this database uses the requested in-place state transition. Future code must copy rows, never move/share mutable children. Logical keys are preserved while physical UUIDs change.

- UNIQUE(invitation_id, sequence), positive numbering and a partial unique index permit at most one draft per invitation. A draft pointer may be null during lifecycle transitions; the later service maintains it explicitly.
- Follow-up, initially deferred composite FKs enforce both pointer ownership and pointer kind using constant generated discriminator columns. A transaction can transition a draft, clear/move its pointer and change the live pointer before commit. Published root state requires a live pointer. Pointers cannot reference another invitation or the wrong version kind.
- Existing published versions and all eight version-owned child tables reject insertion/update/deletion of frozen content. Child writes lock the version row against concurrent publication. Version ID, invitation ownership and sequence cannot be edited. No application bypass flag exists.
- Publication requires a released pinned template, publication timestamp, primary event and ready linked media. Same-version primary-event existence is a deferred FK. Required sections/people, manifest options and RSVP-setting consistency remain future publishing validation; these triggers are not a publishing service.
- Create versions as drafts. Released template versions and ready media cannot change; catalog retirement happens on the template root. Later releases never update old pointers.
- Draft edit-counter coordination remains the future save service's responsibility. Triggers maintain timestamps, not application save counters.

## Constraints and indexes

Unique indexes cover slug/code, template versions, revision numbers, logical child keys and ordered sections/people/events. Reorder uniqueness is deferred. Dedicated indexes cover customer/status lists, event dates/venues, media order and asset references, RSVP chronology, payment/audit chronology, pending outbox and profile FKs. Do not add duplicate indexes for already-covered unique prefixes. Additional composite version uniqueness exists specifically to support ownership/kind FKs.

Checks bound text/config sizes, positive sequence/bytes/dimensions/amounts, nonnegative order, paired coordinate ranges and end ≥ start. RSVP hard limit is 100; attending requires 1–100, declined requires zero. The future endpoint must additionally enforce each invitation's lower configured limit, deadline, live availability and rate limits. Global contact/name uniqueness is intentionally absent.

JSONB exists only for object-shaped presentation options and audit metadata, each bounded to 8 KiB of text. Template-specific option schemas are deferred to the registry; no invitation or executable template is stored as a JSON blob. Link checks allow HTTP(S) shape only; safe host/URL parsing and escaped rendering remain application responsibilities.

## Access and retention

All 21 application tables enable RLS, have no client policies and revoke client grants. Anonymous and authenticated users—including active/inactive administrators—have no access until the Auth phase defines membership policies. No public read projection or RSVP write policy exists. The service role receives DML only, not TRUNCATE, and still obeys triggers. Private trigger functions use a fixed empty search path and no security-definer elevation.

RESTRICT protects customers, invitation roots, referenced template versions/assets and operational history. CASCADE is limited to version-owned content/associations and is blocked by immutability for published content. Unreferenced drafts can be deleted after clearing their pointers. Root deletion and slug changes are blocked, reserving URLs; archive instead. Referenced profiles/Auth users are retained and deactivated rather than cascaded away.

Deletion of published history, ready media, ledger/audit rows and personal-data erasure requires a separately reviewed retention migration/process. No erasure bypass or automated cleanup ships now. Hosting/retention duration and accounting policy remain unresolved; indefinite PII retention is not a product promise.

## Validation and type boundary

`sh supabase/tests/run-local.sh` applies migrations in a disposable native PostgreSQL cluster and runs rollback-only fixtures for constraints, published immutability, draft isolation, media ownership and default-deny access. The runner supplies minimal Auth/role stand-ins; full Supabase Auth integration remains untested. No heavy services or remote project are required.

Generated TypeScript types are deferred until local Supabase tooling is available. Existing `lib/supabase` factories are the boundary; generate `types/database.generated.ts` and parameterize them before application queries. No hand-written table mirrors or production template seeds.

## Phase 6A draft operations

`20261001170048_admin_draft_authoring.sql` adds three service-role-only RPCs, not tables/policies: `admin_invitation_list`, `admin_invitation_draft`, `admin_save_invitation_draft`. All use security-invoker rights, empty search paths and a locked active-admin check. Existing RLS/client grants and publication guards remain unchanged. The server supplies the verified actor; browsers cannot execute these functions.

Save atomically creates root/version/children without a customer, pins `ivory-botanical@1`, and establishes the draft pointer. On edit, it locks root/draft, checks `edit_counter`, updates normalized rows and increments the counter. It never updates published versions or live pointers. The first real save can register draft catalog/template-version metadata; it does not seed invitations, release templates or provision Auth. No editable draft means no edit/clone operation. Unsupported richer draft content is rejected.

Phase 6A supports two people, one primary event/venue and six registered sections. Contact fields remain private; render projection is separately validated in application code. `supabase/tests/draft_authoring.sql` runs rollback-only creation/update/duplicate/conflict/authorization/published-isolation checks. `GENERATE_RPC_TYPES=1 sh supabase/tests/run-local.sh` regenerates `types/draft-database.generated.ts` by native PostgreSQL signature introspection. These are RPC-only SDK types, not hand-maintained table mirrors; full table-query types and real Supabase Auth/Data API integration remain deferred.

Phase 6C now adds `types/database.generated.ts`, generated from the confirmed development project, and uses it for the membership table query. Keep the existing native-generated RPC types for draft saves: remote-generated function arguments currently omit nullability, while the SQL creation contract deliberately accepts null invitation/counter values. No schema or RPC contract changed. All committed migration SQL is applied remotely; README records MCP's assigned timestamp mapping. Remote RLS/grants and anonymous Data API denial are verified; authenticated integration is still pending secure admin setup.

## V1 invitation-only authoring

`20261001194538_optional_customer_linkage.sql` makes `invitations.customer_id` nullable and replaces the three draft RPC bodies. The restrictive FK, existing links, customer rows, private operations/payment tables, RLS and grants are retained. No old migration or historical content is changed. New saves create only invitation-production rows; editing historical linked invitations does not read or update customers. Contact-bearing payloads are rejected. Reads omit customer/contact data; lists use the version title, falling back to the stable slug. Server actor checks, optimistic counters, template pinning and published immutability are unchanged.

Customer CRM/contact CRUD and payment operations are deferred beyond V1; communication, contacts, enquiries and payment discussions remain in WhatsApp. Local rollback tests cover customer-free creation, list/read/edit/conflict, rejection of contact payloads, FK integrity, historical-link preservation and published isolation.

### Draft conflict HTTP adapter

`20261002174209_draft_save_http_conflict.sql` adds the service-role-only, security-invoker `admin_save_invitation_draft_http` adapter. The existing save function, locks, counter check and intentional SQLSTATE `40001` remain unchanged. PostgREST 14.18 on `kshanam-dev` retries that exception indefinitely; a direct HTTP reproduction and repeated database errors confirmed the backend defect described in [Supabase's troubleshooting guide](https://supabase.com/docs/guides/troubleshooting/high-cpu-and-infinite-transaction-retries-when-using-custom-error-codes-in-rpc-functions-77326b).

The adapter catches only `40001` with the existing optimistic-conflict message and translates it to `PT409` (HTTP 409). Other errors propagate. The failed save rolls back before the adapter raises; winning content and counters remain intact. No table, policy, client grant or core conflict semantics change. Application saves call this adapter once; SDK POST requests already do not retry. Native signature generation includes both RPCs. Regression checks cover the original SQL conflict, HTTP conflict, winning-data preservation, successful saves and anonymous/authenticated adapter denial.

Development-only remote verification passed on 2026-10-02: nullable linkage, customer-free create/list/read/edit, stale-save rejection, unchanged historical customers/links, all 21 RLS tables and service-role-only RPC grants. The fake record uses slug `dev-test-invitation-only-20261002`. Supabase MCP recorded the forward migration as `20261001194915` (optional_customer_linkage); the repository filename is retained. Generated full database types now reflect nullable/optional customer linkage. Browser verification remains a separate server-secret gate.

## Phase 6D immutable publishing

`20261002181455_immutable_invitation_publishing.sql` adds no tables, columns or RLS policies. It releases the existing `ivory-botanical@1` code-owned template metadata (SHA-256 of the registry, Ivory renderer/styles, section registry and renderer schema at release), retaining already-released versions and rejecting incompatible metadata. Its development MCP history version is `20261002182320`; the repository filename is retained.

A shared private `invitation_render_source(uuid)` allowlists normalized renderer content. The existing draft-read RPC adds draft UUID/current published UUID for private editor state. `admin_publish_invitation` locks the root/draft, rechecks active admin authorization, compares the validated projection and draft UUID/counter, verifies the exact released pin, freezes N, copies supported children into draft N+1, advances both pointers and appends publish-request/audit rows. The root lock serializes saves/publishes; child guards serialize edits against publication. All failures roll back, including failures after the freeze. Increasing counters across copied drafts prevent stale-editor saves. The consumed draft UUID supplies idempotency; replay never moves a newer pointer backwards. Conflicts use `PT409`.

`invitation_public_pointer(text)` returns only a published, unexpired root's live UUID. `invitation_published_source(uuid)` accepts only published rows with released compatible metadata and omits all private root/version/operational fields. Both RPCs and the new private helper are security-invoker with empty search paths and service-role-only EXECUTE. All 21 tables retain default-deny RLS and closed browser grants. Public servers load using a server-only secret, then validate/map again. Immutable data stays normalized; no duplicate snapshot table or invitation JSON column exists.

`supabase/tests/publishing.sql` covers first publish, invalid draft, stale counter/source, authorization, duplicate replay, immutable parent/children, independent next-draft edits, exact pin, republish/history/pointer/slug, unpublished/missing/draft denial, projection privacy and a forced post-freeze audit failure with full rollback. Native signature generation includes the new RPCs; full types are regenerated from `kshanam-dev`.

## Phase 6E media and audio

Forward migration `20261003122644_invitation_media_audio.sql` is applied to `kshanam-dev` as MCP version `20261003124222`. No duplicate media tables were created. `section_media.enabled boolean not null default true` adds explicit audio visibility; existing asset metadata and placement columns cover ownership, type/MIME, dimensions/bytes/duration/checksum, alt text, caption, order and creation time. `media_assets` remains invitation-owned; original pending assets are separate from immutable ready asset copies per published version.

The migration creates two private, MIME/size-restricted Storage buckets, releases a new code-owned `ivory-botanical@2` pin, and retains v1 metadata/renderer. It replaces save/projection/publish functions to support media and gallery without mutating old revisions. `admin_save_invitation_media` locks root/draft, verifies active admin, UUID/counter and ownership, enforces one hero/one audio/up to 20 gallery images, and atomically writes placements. The first media save upgrades only that draft to v2. Invalid/stale plans roll back. Text saves preserve media references.

`admin_invitation_media_sources` is the private staging resolver. `invitation_media_delivery` is the server-only delivery resolver; draft access requires an active admin and current editable pointer, while guest access requires an enabled immutable published reference. All new RPCs are security-invoker, use empty search paths, and grant EXECUTE only to service_role. All 21 public tables retain closed grants/default-deny RLS. No browser Storage policies were added.

Publish requires exact staged Storage objects before freezing a revision. New ready rows and placements are committed with the existing publish-request/audit/pointer transaction. Disabled audio/sections are excluded from published media while preserved in the next editable draft. Original pending assets remain available for republish; new versions receive new ready IDs/paths. Database asset/child guards protect history; a trigger rejects mutation/deletion of referenced published Storage objects. Supabase's built-in direct-deletion guard also remains intact. No physical deletion or orphan cleanup runs in editor/publish flows.

`supabase/tests/media.sql` covers ownership, assignments, alt/caption validation, gallery reorder/removal, audio disable, stale writes, failed staging rollback, independent draft edits, republish, historical delivery, private projection and client grants. It runs locally with minimal Storage stand-ins and also passed rollback-only against `kshanam-dev`. Full project types and native RPC types are regenerated. Real Storage API overwrite/delete attempts return errors, and subsequent downloads verify unchanged bytes.
