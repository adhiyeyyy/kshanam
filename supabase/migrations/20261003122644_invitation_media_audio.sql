begin;

alter table public.section_media add column enabled boolean not null default true;

create or replace function private.invitation_render_source(revision uuid) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare result jsonb;
begin
  select jsonb_build_object(
    'templateId', t.code, 'templateVersion', tv.version,
    'media', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind,
      'mime', a.mime_type, 'width', a.width, 'height', a.height, 'bytes', a.bytes,
      'role', m.role, 'order', m.position, 'alt', m.alt_text, 'caption', m.caption, 'enabled', m.enabled,
      'url', '/media/' || v.id::text || '/' || a.id::text) order by m.section_key,m.position), '[]')
      from public.section_media m join public.media_assets a on a.id=m.asset_id where m.version_id=v.id),
    'version', jsonb_build_object('title', v.title, 'locale', v.locale, 'timezone', v.timezone,
      'welcome', v.invitation_message, 'closing', v.closing_message, 'primaryEventKey', v.primary_event_key),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('key', p.person_key, 'name', p.display_name,
      'role', p.role, 'family', p.family_text) order by p.position), '[]') from public.people p where p.version_id = v.id),
    'venues', (select coalesce(jsonb_agg(jsonb_build_object('key', n.venue_key, 'name', n.name,
      'address', n.address, 'mapUrl', n.map_url) order by n.position), '[]') from public.venues n where n.version_id = v.id),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('key', e.event_key, 'title', e.title,
      'start', e.start_at, 'timezone', e.timezone, 'venueKey', e.venue_key,
      'date', to_char(e.start_at at time zone e.timezone, 'YYYY-MM-DD'),
      'time', to_char(e.start_at at time zone e.timezone, 'HH24:MI')) order by e.position), '[]') from public.events e where e.version_id = v.id),
    'sections', (select coalesce(jsonb_agg(jsonb_build_object('type', s.type, 'enabled', s.enabled,
      'order', s.position) order by s.position), '[]') from public.invitation_sections s where s.version_id = v.id)
  ) into result
  from public.invitation_versions v
  join public.template_versions tv on tv.id = v.template_version_id
  join public.templates t on t.id = tv.template_id
  where v.id = revision;
  if result->'media' = '[]'::jsonb then result := result - 'media'; end if;
  return result;
end;
$$;

create or replace function public.admin_save_invitation_draft(actor uuid, invitation uuid, expected_counter bigint, payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  root public.invitations; draft public.invitation_versions;
  catalog_id uuid; pinned_id uuid; draft_id uuid; result uuid;
  part jsonb; idx integer;
begin
  perform private.require_draft_admin(actor);
  if jsonb_typeof(payload) <> 'object' or octet_length(payload::text) > 20000
    or payload ?| array['customerName','phone','email','customer']
    or payload->>'templateId' <> 'ivory-botanical' or payload->>'templateVersion' not in ('1','2')
    or payload->>'slug' !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or length(payload->>'slug') not between 3 and 80
    or payload->>'slug' = any(array['admin','api','templates','invite','dev','login','new','auth','assets','public','_next'])
    then raise exception 'Invalid draft' using errcode = '22023'; end if;
  if jsonb_array_length(payload->'sections') <> (case when payload->>'templateVersion' = '2' then 7 else 6 end)
    or (select count(distinct s->>'type') from jsonb_array_elements(payload->'sections') s) <> (case when payload->>'templateVersion' = '2' then 7 else 6 end)
    or exists(select 1 from jsonb_array_elements(payload->'sections') s where s->>'type' not in ('hero','welcome','countdown','events','locations','closing','gallery')
      or (s->>'order')::integer not between 0 and 1000)
    or exists(select 1 from jsonb_array_elements(payload->'sections') s where s->>'type' in ('hero','events') and not (s->>'enabled')::boolean)
    or exists(select 1 from jsonb_array_elements(payload->'sections') s where s->>'type' = 'hero' and (s->>'order')::integer <> 0)
    or exists(select 1 from jsonb_array_elements(payload->'sections') s where s->>'type' = 'closing' and (s->>'order')::integer <> 1000)
    then raise exception 'Invalid sections' using errcode = '22023'; end if;

  if invitation is null then
    -- Register code-owned metadata only during an authorized real draft save;
    -- no invitations are seeded and no release is performed.
    insert into public.templates(code, name, category) values ('ivory-botanical','Ivory Botanical','botanical')
      on conflict(code) do nothing;
    select id into catalog_id from public.templates where code = 'ivory-botanical' and catalog_state <> 'retired';
    if catalog_id is null then raise exception 'Template unavailable' using errcode = '22023'; end if;
    insert into public.template_versions(template_id, version, data_schema_version, renderer_key)
      values(catalog_id, (payload->>'templateVersion')::integer, 1, 'ivory-botanical@' || (payload->>'templateVersion')) on conflict(template_id, version) do nothing;
    select id into pinned_id from public.template_versions where template_versions.template_id = catalog_id and version = (payload->>'templateVersion')::integer;
    insert into public.invitations(slug,created_by)
      values(payload->>'slug',actor) returning id into result;
    insert into public.invitation_versions(invitation_id,sequence,template_version_id,locale,timezone,created_by)
      values(result,1,pinned_id,payload->>'locale',payload->>'timezone',actor) returning id into draft_id;
    update public.invitations set draft_version_id = draft_id where id = result;
  else
    select * into root from public.invitations where id = invitation and lifecycle_state <> 'archived' for update;
    if not found then raise exception 'Draft unavailable' using errcode = 'P0002'; end if;
    select * into draft from public.invitation_versions where id = root.draft_version_id and kind = 'draft' for update;
    if not found then raise exception 'Draft unavailable' using errcode = 'P0002'; end if;
    if expected_counter is null or draft.edit_counter <> expected_counter then
      raise exception 'Draft changed; reload before saving' using errcode = '40001'; end if;
    if root.slug <> payload->>'slug' or not exists (
      select 1 from public.template_versions tv join public.templates t on t.id = tv.template_id
      where tv.id = draft.template_version_id and t.code = payload->>'templateId' and tv.version = (payload->>'templateVersion')::integer
    ) then raise exception 'Identity is immutable' using errcode = '22023'; end if;
    -- Refuse richer/foreign drafts rather than silently discarding unsupported content.
    if exists(select 1 from public.people where version_id = draft.id and person_key not in ('person-1','person-2'))
      or exists(select 1 from public.events where version_id = draft.id and (event_key <> 'primary' or end_at is not null or description is not null or dress_code is not null))
      or exists(select 1 from public.venues where version_id = draft.id and (venue_key <> 'venue' or latitude is not null))
      or exists(select 1 from public.invitation_sections where version_id = draft.id and (section_key <> type or type not in ('hero','welcome','countdown','events','locations','closing','gallery') or title_override is not null or variant is not null or presentation_options <> '{}'))
      or exists(select 1 from public.section_text_items where version_id = draft.id)
      or exists(select 1 from public.rsvp_settings where version_id = draft.id)
      then raise exception 'Unsupported draft content' using errcode = '22023'; end if;
    result := root.id; draft_id := draft.id;
  end if;
  update public.invitation_versions set locale = payload->>'locale', timezone = payload->>'timezone',
    title = (payload->>'person1') || ' and ' || (payload->>'person2'), invitation_message = payload->>'welcome',
    closing_message = payload->>'closing', primary_event_key = 'primary', edit_counter = edit_counter + 1 where id = draft_id;
  for idx in 1..2 loop
    insert into public.people(version_id,person_key,role,display_name,family_text,position)
      values(draft_id,'person-'||idx,'partner',payload->>('person'||idx),nullif(payload->>('family'||idx),''),idx)
      on conflict(version_id,person_key) do update set display_name = excluded.display_name, family_text = excluded.family_text;
  end loop;
  insert into public.venues(version_id,venue_key,name,address,map_url)
    values(draft_id,'venue',payload->>'venueName',payload->>'address',nullif(payload->>'mapUrl',''))
    on conflict(version_id,venue_key) do update set name = excluded.name, address = excluded.address, map_url = excluded.map_url;
  insert into public.events(version_id,event_key,title,event_type,start_at,timezone,venue_key,position)
    values(draft_id,'primary',payload->>'eventTitle','wedding',(payload->>'startAt')::timestamptz,payload->>'timezone','venue',0)
    on conflict(version_id,event_key) do update set title = excluded.title, start_at = excluded.start_at, timezone = excluded.timezone;
  for part in select * from jsonb_array_elements(payload->'sections') loop
    insert into public.invitation_sections(version_id,section_key,type,enabled,position)
      values(draft_id,part->>'type',part->>'type',(part->>'enabled')::boolean,(part->>'order')::integer)
      on conflict(version_id,section_key) do update set enabled = excluded.enabled, position = excluded.position;
  end loop;
  insert into public.section_events(version_id,section_key,event_key,position) values(draft_id,'events','primary',0)
    on conflict(version_id,section_key,event_key) do nothing;
  update public.invitations set updated_at = clock_timestamp() where id = result;
  return result;
end;
$$;

create or replace function public.admin_publish_invitation(actor uuid, invitation uuid, expected_version uuid,
  expected_counter bigint, validated_source jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  root public.invitations; draft public.invitation_versions; published public.invitation_versions;
  next_draft uuid; source jsonb; original_media jsonb; placement jsonb; promoted uuid; key text; hash text;
begin
  perform private.require_draft_admin(actor);
  select * into root from public.invitations where id = invitation and lifecycle_state <> 'archived' for update;
  if not found then raise exception 'Invitation unavailable' using errcode = 'P0002'; end if;

  -- Draft UUID is a server-bound idempotency key. Retries never move a newer pointer backwards.
  select v.* into published from public.publish_requests r join public.invitation_versions v on v.id = r.resulting_version_id
    where r.invitation_id = root.id and r.idempotency_key = expected_version;
  if found then
    if expected_counter is distinct from published.edit_counter then
      raise exception 'Draft changed; reload before publishing' using errcode = 'PT409';
    end if;
    return jsonb_build_object('versionId', published.id, 'slug', root.slug, 'publishedAt', published.published_at);
  end if;
  select * into draft from public.invitation_versions where id = root.draft_version_id and kind = 'draft' for update;
  if not found then raise exception 'Draft unavailable' using errcode = 'P0002'; end if;
  if expected_version is distinct from draft.id or expected_counter is distinct from draft.edit_counter then
    raise exception 'Draft changed; reload before publishing' using errcode = 'PT409';
  end if;
  source := private.invitation_render_source(draft.id);
  -- The server validates this projection with authoring + renderer Zod schemas.
  -- Compare under the parent lock so neither saves nor direct child writes can race validation.
  if validated_source is null or source is distinct from validated_source then
    raise exception 'Draft changed; reload before publishing' using errcode = 'PT409';
  end if;
  perform 1 from public.template_versions tv join public.templates t on t.id = tv.template_id
    where tv.id = draft.template_version_id and t.code = 'ivory-botanical' and tv.version in (1,2)
    and tv.renderer_key = 'ivory-botanical@' || tv.version::text and tv.data_schema_version = 1
    and tv.release_state = 'released' and t.catalog_state <> 'retired' for share of tv, t;
  if not found then raise exception 'Unsupported template pin' using errcode = '22023'; end if;
  -- Refuse unsupported content rather than silently losing it during next-draft copying.
  if draft.primary_event_key is distinct from 'primary' or nullif(btrim(draft.title), '') is null
    or nullif(btrim(draft.invitation_message), '') is null or nullif(btrim(draft.closing_message), '') is null
    or (select count(*) from public.people where version_id = draft.id) <> 2
    or exists(select 1 from public.people where version_id = draft.id and (person_key not in ('person-1','person-2') or role <> 'partner'))
    or (select count(*) from public.events where version_id = draft.id) <> 1
    or exists(select 1 from public.events where version_id = draft.id and (event_key <> 'primary' or venue_key is distinct from 'venue' or end_at is not null or description is not null or dress_code is not null))
    or (select count(*) from public.venues where version_id = draft.id) <> 1
    or exists(select 1 from public.venues where version_id = draft.id and (venue_key <> 'venue' or latitude is not null))
    or (select count(*) from public.invitation_sections where version_id = draft.id) <> (select case when version=2 then 7 else 6 end from public.template_versions where id=draft.template_version_id)
    or exists(select 1 from public.invitation_sections where version_id = draft.id and (section_key <> type or type not in ('hero','welcome','countdown','events','locations','closing','gallery') or title_override is not null or variant is not null or presentation_options <> '{}'
      or (type in ('hero','events') and not enabled) or (type = 'hero' and position <> 0) or (type = 'closing' and position <> 1000)
      or (type not in ('hero','closing') and position not between 1 and 999)))
    or exists(select 1 from public.section_text_items where version_id = draft.id)
    or exists(select 1 from public.rsvp_settings where version_id = draft.id)
    or exists(select 1 from public.section_events where version_id = draft.id and (section_key <> 'events' or event_key <> 'primary'))
    then raise exception 'Unsupported or invalid draft' using errcode = '22023'; end if;

  select coalesce(jsonb_agg(to_jsonb(m)), '[]') into original_media from public.section_media m where version_id=draft.id;
  -- Storage copies are staged in a private bucket before this transaction. Verify each
  -- exact object exists before exposing its reference; a failure rolls back all DB writes.
  for placement in select * from jsonb_array_elements(original_media) loop
    if not (placement->>'enabled')::boolean or not exists(select 1 from public.invitation_sections
      where version_id=draft.id and section_key=placement->>'section_key' and enabled) then
      delete from public.section_media where id=(placement->>'id')::uuid;
      continue;
    end if;
    hash := md5(draft.id::text || ':' || (placement->>'asset_id'));
    promoted := (substr(hash,1,12) || '8' || substr(hash,14,3) || 'a' || substr(hash,18))::uuid;
    key := 'published/invitations/' || root.id::text || '/versions/' || draft.id::text || '/' || promoted::text ||
      case when placement->>'role'='audio' then '/audio.mp3' else '/image.webp' end;
    if not exists(select 1 from storage.objects where bucket_id='invitation-published' and name=key) then
      raise exception 'Media promotion incomplete' using errcode='22023';
    end if;
    insert into public.media_assets(id,invitation_id,private_source_key,public_key,kind,mime_type,bytes,width,height,duration_ms,checksum,readiness,created_by)
      select promoted,invitation_id,key,key,kind,mime_type,bytes,width,height,duration_ms,checksum,'ready',actor
      from public.media_assets where id=(placement->>'asset_id')::uuid and invitation_id=root.id;
    update public.section_media set asset_id=promoted where id=(placement->>'id')::uuid;
  end loop;

  -- Freeze N using the existing guards. All writes below roll back together on failure.
  update public.invitation_versions set kind = 'published', published_at = clock_timestamp() where id = draft.id
    returning * into published;
  insert into public.invitation_versions(invitation_id, sequence, template_version_id, locale, timezone,
    edit_counter, title, invitation_message, closing_message, primary_event_key, created_by)
    values(root.id, draft.sequence + 1, draft.template_version_id, draft.locale, draft.timezone,
      draft.edit_counter + 1, draft.title, draft.invitation_message, draft.closing_message, draft.primary_event_key, actor)
    returning id into next_draft;
  -- New physical IDs, same logical keys. No mutable rows shared with published history.
  insert into public.people(version_id, person_key, role, display_name, family_text, position)
    select next_draft, person_key, role, display_name, family_text, position from public.people where version_id = draft.id;
  insert into public.venues(version_id, venue_key, name, address, map_url, position)
    select next_draft, venue_key, name, address, map_url, position from public.venues where version_id = draft.id;
  insert into public.events(version_id, event_key, title, event_type, start_at, timezone, venue_key, position)
    select next_draft, event_key, title, event_type, start_at, timezone, venue_key, position from public.events where version_id = draft.id;
  insert into public.invitation_sections(version_id, section_key, type, enabled, position)
    select next_draft, section_key, type, enabled, position from public.invitation_sections where version_id = draft.id;
  insert into public.section_events(version_id, section_key, event_key, position)
    select next_draft, section_key, event_key, position from public.section_events where version_id = draft.id;
  insert into public.section_media(invitation_id,version_id,section_key,asset_id,role,position,alt_text,caption,enabled)
    select root.id,next_draft,x.section_key,x.asset_id,x.role,x.position,x.alt_text,x.caption,x.enabled
    from jsonb_to_recordset(original_media) x(section_key text,asset_id uuid,role text,position integer,alt_text text,caption text,enabled boolean);
  update public.invitations set draft_version_id = next_draft, published_version_id = published.id,
    lifecycle_state = 'published' where id = root.id;
  insert into public.publish_requests(invitation_id, idempotency_key, resulting_version_id, actor_id)
    values(root.id, draft.id, published.id, actor);
  insert into public.audit_events(invitation_id, actor_id, action, target_version_id)
    values(root.id, actor, 'publish', published.id);
  return jsonb_build_object('versionId', published.id, 'slug', root.slug, 'publishedAt', published.published_at);
end;
$$;



-- Ivory v1 remains released and untouched. Media capability uses an explicit v2 pin.
insert into public.template_versions(template_id,version,data_schema_version,renderer_key,release_state,manifest_checksum)
  select id,2,1,'ivory-botanical@2','released','sha256:bed80e9627fd7566b4fde0bd5e5d9e5c85d3960c8a845f5156d817fdab387067' from public.templates where code='ivory-botanical';

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
  ('invitation-drafts','invitation-drafts',false,12582912,array['image/webp','audio/mpeg']),
  ('invitation-published','invitation-published',false,12582912,array['image/webp','audio/mpeg']);
-- No browser Storage policies: all uploads and delivery use the server boundary.

create function public.admin_save_invitation_media(actor uuid, invitation uuid, expected_version uuid,
  expected_counter bigint, placements jsonb, new_asset jsonb default null) returns void
language plpgsql security invoker set search_path='' as $$
declare root public.invitations; draft public.invitation_versions; item jsonb; a public.media_assets; pin uuid;
begin
  perform private.require_draft_admin(actor);
  select * into root from public.invitations where id=invitation and lifecycle_state<>'archived' for update;
  select * into draft from public.invitation_versions where id=root.draft_version_id and kind='draft' for update;
  if not found then raise exception 'Draft unavailable' using errcode='P0002'; end if;
  if draft.id is distinct from expected_version or draft.edit_counter is distinct from expected_counter then
    raise exception 'Draft changed; reload before saving media' using errcode='PT409'; end if;
  if jsonb_typeof(placements)<>'array' or jsonb_array_length(placements)>22 or octet_length(placements::text)>30000
    or (select count(distinct x->>'id') from jsonb_array_elements(placements) x)<>jsonb_array_length(placements)
    or (select count(*) from jsonb_array_elements(placements) x where x->>'role'='hero')>1
    or (select count(*) from jsonb_array_elements(placements) x where x->>'role'='audio')>1
    or (select count(*) from jsonb_array_elements(placements) x where x->>'role'='gallery')>20
    then raise exception 'Invalid media placements' using errcode='22023'; end if;
  if new_asset is not null then
    if new_asset->>'kind' not in ('image','audio') or (new_asset->>'bytes')::bigint not between 1 and 12582912
      or new_asset->>'mime' <> (case when new_asset->>'kind'='image' then 'image/webp' else 'audio/mpeg' end)
      or new_asset->>'path' <> 'draft/invitations/' || invitation::text || '/' || (new_asset->>'id') ||
        (case when new_asset->>'kind'='image' then '/image.webp' else '/audio.mp3' end)
      or (new_asset->>'kind'='image' and ((new_asset->>'width')::integer not between 1 and 1600 or (new_asset->>'height')::integer not between 1 and 1600))
      or new_asset->>'checksum' !~ '^[a-f0-9]{64}$'
      or not exists(select 1 from storage.objects where bucket_id='invitation-drafts' and name=new_asset->>'path')
      then raise exception 'Invalid uploaded asset' using errcode='22023'; end if;
    insert into public.media_assets(id,invitation_id,private_source_key,kind,mime_type,bytes,width,height,duration_ms,checksum,created_by)
      values((new_asset->>'id')::uuid,invitation,new_asset->>'path',new_asset->>'kind',new_asset->>'mime',
        (new_asset->>'bytes')::bigint,(new_asset->>'width')::integer,(new_asset->>'height')::integer,(new_asset->>'duration')::bigint,new_asset->>'checksum',actor);
  end if;
  select tv.id into pin from public.template_versions tv join public.templates t on t.id=tv.template_id
    where t.code='ivory-botanical' and tv.version=2 and tv.release_state='released';
  if pin is null then raise exception 'Media template unavailable' using errcode='22023'; end if;
  update public.invitation_versions set template_version_id=pin,edit_counter=edit_counter+1 where id=draft.id;
  insert into public.invitation_sections(version_id,section_key,type,enabled,position)
    values(draft.id,'gallery','gallery',true,(select min(n) from generate_series(50,999) n where not exists(select 1 from public.invitation_sections s where s.version_id=draft.id and s.position=n))) on conflict(version_id,section_key) do nothing;
  delete from public.section_media where version_id=draft.id;
  for item in select * from jsonb_array_elements(placements) loop
    select * into a from public.media_assets where id=(item->>'id')::uuid and invitation_id=invitation and readiness='pending';
    if not found then raise exception 'Asset does not belong to this editable invitation' using errcode='22023'; end if;
    if item->>'role' not in ('hero','gallery','audio') or (item->>'order')::integer not between 0 and 20
      or jsonb_typeof(item->'enabled')<>'boolean'
      or length(item->>'alt')>300 or length(coalesce(item->>'caption',''))>300
      or (a.kind='image' and (item->>'role'='audio' or nullif(btrim(item->>'alt'),'') is null))
      or (a.kind='audio' and item->>'role'<>'audio')
      then raise exception 'Invalid media metadata' using errcode='22023'; end if;
    insert into public.section_media(invitation_id,version_id,section_key,asset_id,role,position,alt_text,caption,enabled)
      values(invitation,draft.id,case when item->>'role'='gallery' then 'gallery' else 'hero' end,a.id,
        item->>'role',(item->>'order')::integer,coalesce(item->>'alt',''),nullif(btrim(item->>'caption'),''),(item->>'enabled')::boolean);
  end loop;
  update public.invitations set updated_at=clock_timestamp() where id=invitation;
end; $$;

-- Server-only path resolver; public callers can never select a path directly.
create function public.invitation_media_delivery(revision uuid, asset uuid, actor uuid default null) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare result jsonb; v public.invitation_versions;
begin
  select * into v from public.invitation_versions where id=revision;
  if not found then return null; end if;
  if v.kind='draft' then
    perform private.require_draft_admin(actor);
    if not exists(select 1 from public.invitations where draft_version_id=v.id and lifecycle_state<>'archived') then return null; end if;
  elsif not exists(select 1 from public.invitations where id=v.invitation_id and lifecycle_state='published'
    and (expires_at is null or expires_at>now())) then return null;
  end if;
  select jsonb_build_object('path',case when v.kind='draft' then a.private_source_key else a.public_key end,
    'bucket',case when v.kind='draft' then 'invitation-drafts' else 'invitation-published' end,
    'mime',a.mime_type,'bytes',a.bytes,'checksum',a.checksum,'published',v.kind='published') into result
  from public.section_media m join public.media_assets a on a.id=m.asset_id
    join public.invitation_sections s on s.version_id=m.version_id and s.section_key=m.section_key
  where m.version_id=revision and m.asset_id=asset and (v.kind='draft' or (m.enabled and s.enabled and a.readiness='ready'));
  return result;
end; $$;

create function public.admin_invitation_media_sources(actor uuid, invitation uuid, revision uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
  perform private.require_draft_admin(actor);
  select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'path',a.private_source_key,'checksum',a.checksum,'role',m.role)), '[]') into result
    from public.section_media m join public.media_assets a on a.id=m.asset_id
      join public.invitation_sections s on s.version_id=m.version_id and s.section_key=m.section_key
      join public.invitations i on i.id=m.invitation_id
    where i.id=invitation and i.draft_version_id=revision and m.version_id=revision and m.enabled and s.enabled;
  return result;
end; $$;

create function private.guard_published_storage() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if old.bucket_id='invitation-published' and exists(select 1 from public.media_assets where public_key=old.name and readiness='ready') then
    raise exception 'Published storage objects are immutable' using errcode='23514';
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end; $$;
create trigger guard_invitation_published_storage before update or delete on storage.objects
  for each row execute function private.guard_published_storage();

revoke all on function public.admin_save_invitation_media(uuid,uuid,uuid,bigint,jsonb,jsonb),
  public.invitation_media_delivery(uuid,uuid,uuid), public.admin_invitation_media_sources(uuid,uuid,uuid),
  private.guard_published_storage() from public,anon,authenticated;
grant execute on function public.admin_save_invitation_media(uuid,uuid,uuid,bigint,jsonb,jsonb),
  public.invitation_media_delivery(uuid,uuid,uuid), public.admin_invitation_media_sources(uuid,uuid,uuid),
  private.guard_published_storage() to service_role;
commit;
