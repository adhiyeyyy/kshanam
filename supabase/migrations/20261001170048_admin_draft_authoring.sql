begin;

-- Invoker functions are reachable only by the server service role. The actor is
-- supplied from verified Auth by the service, never from a browser form.
create function private.require_draft_admin(actor uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.profiles where id = actor and active and role = 'admin' for share;
  if not found then raise exception 'Admin required' using errcode = '42501'; end if;
end;
$$;
revoke all on function private.require_draft_admin(uuid) from public, anon, authenticated;
grant execute on function private.require_draft_admin(uuid) to service_role;

create function public.admin_invitation_list(actor uuid, page integer default 0) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare result jsonb;
begin
  perform private.require_draft_admin(actor);
  if page < 0 or page > 100000 then raise exception 'Invalid page' using errcode = '22023'; end if;
  select coalesce(jsonb_agg(to_jsonb(x)), '[]') into result from (
    select i.id, i.slug, c.name as customer_name, i.lifecycle_state, i.updated_at,
      i.draft_version_id, i.published_version_id, t.code as template_id, tv.version as template_version
    from public.invitations i join public.customers c on c.id = i.customer_id
    left join public.invitation_versions v on v.id = coalesce(i.draft_version_id, i.published_version_id)
    left join public.template_versions tv on tv.id = v.template_version_id
    left join public.templates t on t.id = tv.template_id
    order by i.updated_at desc, i.id limit 50 offset page * 50
  ) x;
  return result;
end;
$$;

create function public.admin_invitation_draft(actor uuid, invitation uuid) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare result jsonb;
begin
  perform private.require_draft_admin(actor);
  select jsonb_build_object(
    'id', i.id, 'slug', i.slug, 'editCounter', v.edit_counter,
    'templateId', t.code, 'templateVersion', tv.version,
    'customer', jsonb_build_object('name', c.name, 'phone', c.phone, 'email', c.email),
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
  from public.invitations i join public.customers c on c.id = i.customer_id
  join public.invitation_versions v on v.id = i.draft_version_id and v.kind = 'draft'
  join public.template_versions tv on tv.id = v.template_version_id
  join public.templates t on t.id = tv.template_id
  where i.id = invitation and i.lifecycle_state <> 'archived';
  return result;
end;
$$;

create function public.admin_save_invitation_draft(actor uuid, invitation uuid, expected_counter bigint, payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  root public.invitations; draft public.invitation_versions;
  customer_id uuid; catalog_id uuid; pinned_id uuid; draft_id uuid; result uuid;
  part jsonb; idx integer;
begin
  perform private.require_draft_admin(actor);
  if jsonb_typeof(payload) <> 'object' or octet_length(payload::text) > 20000
    or payload->>'templateId' <> 'ivory-botanical' or payload->>'templateVersion' <> '1'
    or payload->>'slug' !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    or length(payload->>'slug') not between 3 and 80
    or payload->>'slug' = any(array['admin','api','templates','invite','dev','login','new','auth','assets','public','_next'])
    then raise exception 'Invalid draft' using errcode = '22023'; end if;
  if jsonb_array_length(payload->'sections') <> 6
    or (select count(distinct s->>'type') from jsonb_array_elements(payload->'sections') s) <> 6
    or exists(select 1 from jsonb_array_elements(payload->'sections') s where s->>'type' not in ('hero','welcome','countdown','events','locations','closing')
      or (s->>'order')::integer not between 0 and 1000)
    or exists(select 1 from jsonb_array_elements(payload->'sections') s where s->>'type' in ('hero','events') and not (s->>'enabled')::boolean)
    or exists(select 1 from jsonb_array_elements(payload->'sections') s where s->>'type' = 'hero' and (s->>'order')::integer <> 0)
    or exists(select 1 from jsonb_array_elements(payload->'sections') s where s->>'type' = 'closing' and (s->>'order')::integer <> 1000)
    then raise exception 'Invalid sections' using errcode = '22023'; end if;

  if invitation is null then
    -- Register code-owned metadata only during an authorized real draft save;
    -- no customers/invitations are seeded and no release is performed.
    insert into public.templates(code, name, category) values ('ivory-botanical','Ivory Botanical','botanical')
      on conflict(code) do nothing;
    select id into catalog_id from public.templates where code = 'ivory-botanical' and catalog_state <> 'retired';
    if catalog_id is null then raise exception 'Template unavailable' using errcode = '22023'; end if;
    insert into public.template_versions(template_id, version, data_schema_version, renderer_key)
      values(catalog_id, 1, 1, 'ivory-botanical@1') on conflict(template_id, version) do nothing;
    select id into pinned_id from public.template_versions where template_versions.template_id = catalog_id and version = 1;
    insert into public.customers(name, phone, email, created_by)
      values(payload->>'customerName',payload->>'phone',nullif(payload->>'email',''),actor) returning id into customer_id;
    insert into public.invitations(customer_id,slug,created_by)
      values(customer_id,payload->>'slug',actor) returning id into result;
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
      where tv.id = draft.template_version_id and t.code = payload->>'templateId' and tv.version = 1
    ) then raise exception 'Identity is immutable' using errcode = '22023'; end if;
    -- Refuse richer/foreign drafts rather than silently discarding unsupported content.
    if exists(select 1 from public.people where version_id = draft.id and person_key not in ('person-1','person-2'))
      or exists(select 1 from public.events where version_id = draft.id and (event_key <> 'primary' or end_at is not null or description is not null or dress_code is not null))
      or exists(select 1 from public.venues where version_id = draft.id and (venue_key <> 'venue' or latitude is not null))
      or exists(select 1 from public.invitation_sections where version_id = draft.id and (section_key <> type or type not in ('hero','welcome','countdown','events','locations','closing') or title_override is not null or variant is not null or presentation_options <> '{}'))
      or exists(select 1 from public.section_media where version_id = draft.id)
      or exists(select 1 from public.section_text_items where version_id = draft.id)
      or exists(select 1 from public.rsvp_settings where version_id = draft.id)
      then raise exception 'Unsupported draft content' using errcode = '22023'; end if;
    result := root.id; draft_id := draft.id;
    update public.customers set name = payload->>'customerName', phone = payload->>'phone', email = nullif(payload->>'email','') where id = root.customer_id;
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

revoke all on function public.admin_invitation_list(uuid,integer), public.admin_invitation_draft(uuid,uuid),
  public.admin_save_invitation_draft(uuid,uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.admin_invitation_list(uuid,integer), public.admin_invitation_draft(uuid,uuid),
  public.admin_save_invitation_draft(uuid,uuid,bigint,jsonb) to service_role;
commit;
