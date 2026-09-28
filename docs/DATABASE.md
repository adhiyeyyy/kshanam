# Database contract

Normalized PostgreSQL model; UUID primary keys unless noted. All mutable records carry timestamps. Money uses integer minor units plus currency, never floating point. Event instants use `timestamptz` plus IANA timezone. This specifies migrations; it does not create resources.

## Tables

| Table | Principal columns and relationships |
|---|---|
| `admin_profiles` | `user_id` PK/FK → Auth users; display_name, active, role (`admin` in V1). Membership is provisioned outside public signup. |
| `customers` | id PK; name, normalized phone, optional email, internal notes; created_by → admin. Contacts are not unique: households can share them. |
| `templates` | id text PK (stable machine ID); name, category, description, catalog_state, sort_order. |
| `template_versions` | id PK; template_id FK; version, data_schema_version, manifest_checksum, renderer_key, release_state. UNIQUE(template_id, version). Released rows immutable. |
| `invitations` | id PK; customer_id FK; slug, lifecycle_state, draft_version_id, published_version_id, created_by FK, optional expires_at. UNIQUE lower-case slug; slug never reused. |
| `invitation_versions` | id PK; invitation_id FK; kind (`draft`/`published`), sequence, template_version_id FK; edit_counter, title, invitation_message, closing_message, primary_event_key, created_by, published_at. UNIQUE(invitation_id, sequence); one draft per invitation. |
| `couple_people` | id PK; version_id FK; person_key (stable across snapshots), position, display_name, optional family_text. UNIQUE(version_id, person_key), UNIQUE(version_id, position). Two people required at publish. |
| `sections` | id PK; version_id FK; section_key (stable across snapshots), type, enabled, position, variant, bounded validated `presentation_options` JSONB. UNIQUE(version_id, section_key), UNIQUE(version_id, position). |
| `venues` | id PK; version_id FK; venue_key, name, address, optional latitude/longitude and map_url. UNIQUE(version_id, venue_key). |
| `events` | id PK; version_id FK; event_key, title, start_at, optional end_at, timezone, venue_key, description, dress_code. UNIQUE(version_id, event_key); composite FK (version_id, venue_key) → venues. |
| `section_events` | (version_id, section_key, event_key) composite PK; position. Composite FKs → same-version sections/events. Allows timeline and venue presentations without duplicating event data. |
| `media_assets` | id PK; invitation_id FK; private_source_key, optional immutable public_key, kind, MIME, bytes, dimensions/duration, checksum, readiness, created_by. Object keys unique; content is never overwritten. |
| `section_media` | id PK; version_id, section_key, asset_id; role, position, alt_text, caption, focal_x/y. Composite section FK; UNIQUE(version_id, section_key, role, position). |
| `section_text_items` | id PK; version_id, section_key composite FK; item_key, position, heading, body, optional validated link_url. Structured welcome, travel, accommodation and gift content; no arbitrary HTML. |
| `rsvp_settings` | version_id PK/FK; enabled, deadline, max_party_size, consent_text. Section visibility must agree with settings. |
| `rsvp_responses` | id PK; invitation_id FK; viewed_version_id FK, request_id, guest_name, optional contact, attendance, party_size, message, consent_at, created_at. UNIQUE(invitation_id, request_id) for retry idempotency; no name/contact deduplication. |
| `invitation_operations` | invitation_id PK/FK; approval_state, approved_at, payment_state, delivery_state, delivered_at, assigned_admin FK, internal_notes. Never public. |
| `payments` | id PK; invitation_id FK; kind (receipt/refund), amount_minor, currency, method, external_reference, occurred_at, recorded_by FK. Manual ledger; correction entries preserve history. |
| `publish_requests` | id PK; invitation_id FK; idempotency_key, resulting_version_id FK, actor_id FK. UNIQUE(invitation_id, idempotency_key); committed with publication. |
| `audit_events` | id PK; invitation_id FK nullable, actor_id nullable, action, target_version_id nullable, timestamp; bounded non-sensitive metadata JSONB. Append-only. |
| `cache_outbox` | id PK; invitation_id FK, version_id FK, action, attempts, next_attempt_at, completed_at. Transactionally queued; idempotently processed. |

## Integrity and indexes

- Composite UNIQUE(invitation_id, id) on versions supports same-invitation draft/live pointer FKs. Deferred constraints permit initial invitation/draft creation; triggers enforce pointer kinds. Published pointer may be null, but published lifecycle requires one.
- Draft child rows are mutable; published version and child rows reject update/delete outside the controlled retention procedure. Clone the full graph when publishing; keep logical person/section/event/venue keys while allocating new row IDs.
- Version primary_event_key references that version's event; use a deferred composite FK. Section media must belong to the version's invitation; enforce with a database constraint trigger. RSVP viewed version must belong to its invitation. Publication validates active supported section types and all required references.
- Index every referencing FK used for joins/deletion. Additional indexes: invitations(customer_id), invitations(lifecycle_state, updated_at DESC), versions(invitation_id, kind), events(version_id, start_at), RSVP(invitation_id, created_at DESC), payments(invitation_id, occurred_at), audit(invitation_id, timestamp), pending outbox(next_attempt_at) partial.
- Check nonnegative positions, amounts/bytes, valid coordinate ranges, positive party sizes and end_at ≥ start_at. Deferrable section-order uniqueness permits reorder in a single transaction. Database guarantees shape/integrity; shared domain validators enforce template-specific rules.
- JSONB is restricted to schema-validated presentation options and bounded audit metadata. Names, dates, sections, events, media and payments remain relational. Runtime view models may be assembled objects; they are not the source of truth.

## Access and retention

Apply RLS to all tables. Active admins access operational data; public loaders use a narrow server-only published projection as specified in ARCHITECTURE. RSVP writes pass through the dedicated endpoint; responses stay admin-only.

Use RESTRICT for referenced templates, published versions and assets. Archive invitations first. Never reuse slugs; retain a non-PII tombstone after erasure. Explicit retention jobs remove revisions/children in dependency order, then unreferenced storage objects after a grace period. Removing a draft reference cannot delete media used by published history. Admin deletion preserves audit attribution through nullable IDs or a retained non-login profile. Customer/RSVP deletion, accounting retention, backups and media expiry require an agreed policy before launch; do not retain all personal data indefinitely by default.
