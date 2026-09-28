-- Schema only. No accounts, template seeds, public policies or publishing service.
begin;

create schema if not exists private;
revoke all on schema private from public;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null check (length(btrim(display_name)) between 1 and 200),
  role text not null default 'admin' check (role in ('admin', 'operator')),
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 200),
  phone text check (length(phone) <= 40),
  email text check (length(email) <= 320),
  notes text check (length(notes) <= 10000),
  created_by uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(code) <= 80),
  name text not null check (length(btrim(name)) between 1 and 200),
  category text not null check (length(btrim(category)) between 1 and 80),
  description text,
  catalog_state text not null default 'draft' check (catalog_state in ('draft', 'available', 'retired')),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates(id) on delete restrict,
  version integer not null check (version > 0),
  data_schema_version integer not null check (data_schema_version > 0),
  manifest_checksum text,
  renderer_key text not null check (length(btrim(renderer_key)) between 1 and 200),
  release_state text not null default 'draft' check (release_state in ('draft', 'released')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (template_id, version),
  check (release_state <> 'released' or length(btrim(manifest_checksum)) > 0 and manifest_checksum is not null)
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 1 and 120),
  lifecycle_state text not null default 'draft' check (lifecycle_state in ('draft', 'published', 'unpublished', 'archived')),
  draft_version_id uuid,
  published_version_id uuid,
  -- Constant discriminator columns let deferred FKs enforce pointer kinds.
  draft_kind text generated always as ('draft'::text) stored,
  published_kind text generated always as ('published'::text) stored,
  created_by uuid references public.profiles(id) on delete restrict,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (lifecycle_state <> 'published' or published_version_id is not null)
);

create table public.invitation_versions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete restrict,
  sequence integer not null check (sequence > 0),
  template_version_id uuid not null references public.template_versions(id) on delete restrict,
  kind text not null default 'draft' check (kind in ('draft', 'published')),
  locale text not null default 'en-IN' check (length(btrim(locale)) between 2 and 35),
  timezone text not null default 'Asia/Kolkata',
  edit_counter bigint not null default 0 check (edit_counter >= 0),
  title text check (length(title) <= 300),
  invitation_message text check (length(invitation_message) <= 10000),
  closing_message text check (length(closing_message) <= 10000),
  primary_event_key text,
  created_by uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  unique (invitation_id, sequence),
  unique (invitation_id, id),
  unique (invitation_id, id, kind),
  check ((kind = 'draft' and published_at is null) or (kind = 'published' and published_at is not null))
);
create unique index invitation_versions_one_draft on public.invitation_versions(invitation_id) where kind = 'draft';
alter table public.invitations
  add constraint invitations_draft_fk foreign key (id, draft_version_id, draft_kind)
    references public.invitation_versions(invitation_id, id, kind) deferrable initially deferred,
  add constraint invitations_published_fk foreign key (id, published_version_id, published_kind)
    references public.invitation_versions(invitation_id, id, kind) deferrable initially deferred;

create table public.invitation_sections (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.invitation_versions(id) on delete cascade,
  section_key text not null check (section_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  type text not null check (type ~ '^[a-z][a-z0-9_]*$'),
  enabled boolean not null default true,
  position integer not null check (position >= 0),
  title_override text check (length(title_override) <= 300),
  variant text check (length(variant) <= 80),
  presentation_options jsonb not null default '{}' check (jsonb_typeof(presentation_options) = 'object' and octet_length(presentation_options::text) <= 8192),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, section_key),
  unique (version_id, position) deferrable initially deferred
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.invitation_versions(id) on delete cascade,
  person_key text not null,
  role text not null check (length(btrim(role)) between 1 and 80),
  display_name text not null check (length(btrim(display_name)) between 1 and 300),
  family_text text check (length(family_text) <= 2000),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, person_key),
  unique (version_id, position) deferrable initially deferred
);

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.invitation_versions(id) on delete cascade,
  venue_key text not null,
  name text not null check (length(btrim(name)) between 1 and 300),
  address text not null check (length(btrim(address)) between 1 and 2000),
  latitude numeric(9,6) check (latitude between -90 and 90),
  longitude numeric(9,6) check (longitude between -180 and 180),
  map_url text check (map_url ~ '^https?://' and length(map_url) <= 2048),
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, venue_key),
  check ((latitude is null) = (longitude is null))
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.invitation_versions(id) on delete cascade,
  event_key text not null,
  title text not null check (length(btrim(title)) between 1 and 300),
  event_type text not null check (length(btrim(event_type)) between 1 and 80),
  start_at timestamptz not null,
  end_at timestamptz,
  timezone text not null default 'Asia/Kolkata',
  venue_key text,
  description text check (length(description) <= 10000),
  dress_code text check (length(dress_code) <= 1000),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, event_key),
  unique (version_id, position) deferrable initially deferred,
  foreign key (version_id, venue_key) references public.venues(version_id, venue_key) deferrable initially deferred,
  check (end_at is null or end_at >= start_at)
);
alter table public.invitation_versions add constraint invitation_versions_primary_event_fk
  foreign key (id, primary_event_key) references public.events(version_id, event_key) deferrable initially deferred;

create table public.section_events (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null,
  section_key text not null,
  event_key text not null,
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, section_key, event_key),
  unique (version_id, section_key, position) deferrable initially deferred,
  foreign key (version_id, section_key) references public.invitation_sections(version_id, section_key) on delete cascade,
  foreign key (version_id, event_key) references public.events(version_id, event_key) on delete cascade
);

-- Assets belong to an invitation; version-owned placements hold alt text/order.
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete restrict,
  private_source_key text not null unique check (length(btrim(private_source_key)) between 1 and 1024),
  public_key text unique check (length(btrim(public_key)) between 1 and 1024),
  kind text not null check (kind in ('image', 'audio', 'video')),
  mime_type text not null check (length(mime_type) between 3 and 150),
  bytes bigint not null check (bytes > 0),
  width integer check (width > 0),
  height integer check (height > 0),
  duration_ms bigint check (duration_ms > 0),
  checksum text,
  readiness text not null default 'pending' check (readiness in ('pending', 'ready', 'failed')),
  created_by uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (invitation_id, id),
  check (readiness <> 'ready' or public_key is not null),
  check ((width is null) = (height is null))
);

create table public.section_media (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null,
  version_id uuid not null,
  section_key text not null,
  asset_id uuid not null,
  role text not null check (length(btrim(role)) between 1 and 80),
  position integer not null check (position >= 0),
  alt_text text not null default '' check (length(alt_text) <= 2000),
  caption text check (length(caption) <= 2000),
  focal_x numeric(5,4) check (focal_x between 0 and 1),
  focal_y numeric(5,4) check (focal_y between 0 and 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, section_key, role, position) deferrable initially deferred,
  foreign key (version_id, section_key) references public.invitation_sections(version_id, section_key) on delete cascade,
  foreign key (invitation_id, version_id) references public.invitation_versions(invitation_id, id) on delete cascade,
  foreign key (invitation_id, asset_id) references public.media_assets(invitation_id, id) on delete restrict
);

create table public.section_text_items (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null,
  section_key text not null,
  item_key text not null,
  position integer not null check (position >= 0),
  heading text check (length(heading) <= 300),
  body text check (length(body) <= 10000),
  link_url text check (link_url ~ '^https?://' and length(link_url) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, section_key, item_key),
  unique (version_id, section_key, position) deferrable initially deferred,
  foreign key (version_id, section_key) references public.invitation_sections(version_id, section_key) on delete cascade
);

create table public.rsvp_settings (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null unique references public.invitation_versions(id) on delete cascade,
  enabled boolean not null default false,
  deadline timestamptz,
  max_party_size integer not null default 10 check (max_party_size between 1 and 100),
  consent_text text check (length(consent_text) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete restrict,
  viewed_version_id uuid,
  viewed_kind text generated always as ('published'::text) stored,
  request_id uuid not null,
  guest_name text not null check (length(btrim(guest_name)) between 1 and 200),
  attendance text not null check (attendance in ('attending', 'declined')),
  party_size integer not null check (party_size between 0 and 100),
  message text check (length(message) <= 2000),
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (invitation_id, request_id),
  foreign key (invitation_id, viewed_version_id, viewed_kind)
    references public.invitation_versions(invitation_id, id, kind) on delete restrict,
  check ((attendance = 'declined' and party_size = 0) or (attendance = 'attending' and party_size > 0))
);

create table public.invitation_operations (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations(id) on delete restrict,
  approval_state text not null default 'pending' check (approval_state in ('pending', 'approved', 'changes_requested')),
  approved_at timestamptz,
  payment_state text not null default 'unpaid' check (payment_state in ('unpaid', 'partial', 'paid', 'refunded')),
  delivery_state text not null default 'pending' check (delivery_state in ('pending', 'sent')),
  delivered_at timestamptz,
  assigned_admin uuid references public.profiles(id) on delete restrict,
  internal_notes text check (length(internal_notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete restrict,
  kind text not null check (kind in ('receipt', 'refund')),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  method text not null check (length(btrim(method)) between 1 and 80),
  external_reference text check (length(external_reference) <= 300),
  occurred_at timestamptz not null,
  recorded_by uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.publish_requests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete restrict,
  idempotency_key uuid not null,
  resulting_version_id uuid not null,
  resulting_kind text generated always as ('published'::text) stored,
  actor_id uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (invitation_id, idempotency_key),
  foreign key (invitation_id, resulting_version_id, resulting_kind)
    references public.invitation_versions(invitation_id, id, kind) on delete restrict
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references public.invitations(id) on delete restrict,
  actor_id uuid references public.profiles(id) on delete restrict,
  action text not null check (length(btrim(action)) between 1 and 100),
  target_version_id uuid,
  metadata jsonb not null default '{}' check (jsonb_typeof(metadata) = 'object' and octet_length(metadata::text) <= 8192),
  created_at timestamptz not null default now(),
  foreign key (invitation_id, target_version_id) references public.invitation_versions(invitation_id, id) on delete restrict,
  check (target_version_id is null or invitation_id is not null)
);

create table public.cache_outbox (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete restrict,
  version_id uuid,
  action text not null check (action in ('publish', 'unpublish')),
  attempts integer not null default 0 check (attempts >= 0),
  next_attempt_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (invitation_id, version_id) references public.invitation_versions(invitation_id, id) on delete restrict
);

-- Unique indexes already cover slug, version numbering and most ordered children.
create index customers_created_by_idx on public.customers(created_by);
create index invitations_customer_idx on public.invitations(customer_id);
create index invitations_status_updated_idx on public.invitations(lifecycle_state, updated_at desc);
create index invitations_created_by_idx on public.invitations(created_by);
create index invitation_versions_template_idx on public.invitation_versions(template_version_id);
create index invitation_versions_creator_idx on public.invitation_versions(created_by);
create index events_date_idx on public.events(version_id, start_at);
create index events_venue_idx on public.events(version_id, venue_key);
create index section_events_event_idx on public.section_events(version_id, event_key);
create index media_assets_creator_idx on public.media_assets(created_by);
create index section_media_asset_idx on public.section_media(invitation_id, asset_id);
create index section_media_order_idx on public.section_media(version_id, position);
create index rsvps_created_idx on public.rsvps(invitation_id, created_at desc);
create index invitation_operations_assignee_idx on public.invitation_operations(assigned_admin);
create index payments_occurred_idx on public.payments(invitation_id, occurred_at);
create index payments_recorder_idx on public.payments(recorded_by);
create index publish_requests_actor_idx on public.publish_requests(actor_id);
create index audit_events_created_idx on public.audit_events(invitation_id, created_at);
create index audit_events_actor_idx on public.audit_events(actor_id);
create index cache_outbox_invitation_idx on public.cache_outbox(invitation_id);
create index cache_outbox_pending_idx on public.cache_outbox(next_attempt_at) where completed_at is null;

commit;
