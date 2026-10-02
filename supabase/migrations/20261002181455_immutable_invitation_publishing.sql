begin;

-- Release the existing code-owned pin; never modify an already released version.
insert into public.templates(code, name, category) values ('ivory-botanical', 'Ivory Botanical', 'botanical')
  on conflict(code) do nothing;
insert into public.template_versions(template_id, version, data_schema_version, renderer_key)
  select id, 1, 1, 'ivory-botanical@1' from public.templates where code = 'ivory-botanical'
  on conflict(template_id, version) do nothing;
do $$
begin
  if exists(select 1 from public.template_versions tv join public.templates t on t.id = tv.template_id
    where t.code = 'ivory-botanical' and tv.version = 1
    and (tv.renderer_key <> 'ivory-botanical@1' or tv.data_schema_version <> 1
      or (tv.release_state = 'released' and tv.manifest_checksum is distinct from 'sha256:0233ea0ec662519058b87fe9e9dcf454eb0325f98d29b416418b36dee36f8210'))) then
    raise exception 'Ivory v1 metadata does not match the code-owned pin';
  end if;
end;
$$;
update public.template_versions tv set release_state = 'released', manifest_checksum = 'sha256:0233ea0ec662519058b87fe9e9dcf454eb0325f98d29b416418b36dee36f8210'
  from public.templates t where t.id = tv.template_id and t.code = 'ivory-botanical'
  and tv.version = 1 and tv.release_state = 'draft';

-- One allowlisted normalized projection shared by draft validation and public reads.
create function private.invitation_render_source(revision uuid) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare result jsonb;
begin
  select jsonb_build_object(
    'templateId', t.code, 'templateVersion', tv.version,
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
  return result;
end;
$$;

create or replace function public.admin_invitation_draft(actor uuid, invitation uuid) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare result jsonb;
begin
  perform private.require_draft_admin(actor);
  select private.invitation_render_source(v.id) || jsonb_build_object(
    'id', i.id, 'slug', i.slug, 'editCounter', v.edit_counter, 'draftVersionId', v.id,
    'publishedVersionId', i.published_version_id)
    into result from public.invitations i join public.invitation_versions v on v.id = i.draft_version_id and v.kind = 'draft'
    where i.id = invitation and i.lifecycle_state <> 'archived';
  return result;
end;
$$;

create function public.admin_publish_invitation(actor uuid, invitation uuid, expected_version uuid,
  expected_counter bigint, validated_source jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  root public.invitations; draft public.invitation_versions; published public.invitation_versions;
  next_draft uuid; source jsonb;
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
    where tv.id = draft.template_version_id and t.code = 'ivory-botanical' and tv.version = 1
    and tv.renderer_key = 'ivory-botanical@1' and tv.data_schema_version = 1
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
    or (select count(*) from public.invitation_sections where version_id = draft.id) <> 6
    or exists(select 1 from public.invitation_sections where version_id = draft.id and (section_key <> type or type not in ('hero','welcome','countdown','events','locations','closing') or title_override is not null or variant is not null or presentation_options <> '{}'
      or (type in ('hero','events') and not enabled) or (type = 'hero' and position <> 0) or (type = 'closing' and position <> 1000)
      or (type not in ('hero','closing') and position not between 1 and 999)))
    or exists(select 1 from public.section_media where version_id = draft.id)
    or exists(select 1 from public.section_text_items where version_id = draft.id)
    or exists(select 1 from public.rsvp_settings where version_id = draft.id)
    or exists(select 1 from public.section_events where version_id = draft.id and (section_key <> 'events' or event_key <> 'primary'))
    then raise exception 'Unsupported or invalid draft' using errcode = '22023'; end if;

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
  update public.invitations set draft_version_id = next_draft, published_version_id = published.id,
    lifecycle_state = 'published' where id = root.id;
  insert into public.publish_requests(invitation_id, idempotency_key, resulting_version_id, actor_id)
    values(root.id, draft.id, published.id, actor);
  insert into public.audit_events(invitation_id, actor_id, action, target_version_id)
    values(root.id, actor, 'publish', published.id);
  return jsonb_build_object('versionId', published.id, 'slug', root.slug, 'publishedAt', published.published_at);
end;
$$;

-- These are server-only RPCs, not anonymous database APIs.
create function public.invitation_public_pointer(invitation_slug text) returns uuid
language sql stable security invoker set search_path = '' as $$
  select published_version_id from public.invitations
    where slug = invitation_slug and lifecycle_state = 'published'
    and (expires_at is null or expires_at > now());
$$;
create function public.invitation_published_source(revision uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select private.invitation_render_source(v.id) from public.invitation_versions v
    join public.template_versions tv on tv.id = v.template_version_id
    join public.templates t on t.id = tv.template_id
    where v.id = revision and v.kind = 'published' and tv.release_state = 'released'
    and tv.data_schema_version = 1 and tv.renderer_key = t.code || '@' || tv.version::text;
$$;
revoke all on function private.invitation_render_source(uuid), public.admin_publish_invitation(uuid,uuid,uuid,bigint,jsonb),
  public.invitation_public_pointer(text), public.invitation_published_source(uuid) from public, anon, authenticated;
grant execute on function private.invitation_render_source(uuid), public.admin_publish_invitation(uuid,uuid,uuid,bigint,jsonb),
  public.invitation_public_pointer(text), public.invitation_published_source(uuid) to service_role;
commit;
