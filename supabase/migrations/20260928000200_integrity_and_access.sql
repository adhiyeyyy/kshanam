begin;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create function private.check_timezone() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown timezone' using errcode = '23514';
  end if;
  return new;
end;
$$;

create function private.guard_invitation_identity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Archive invitations; deletion requires a reviewed retention migration' using errcode = '23514';
  end if;
  if new.id <> old.id or new.slug <> old.slug then
    raise exception 'Invitation identity and slug are immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger guard_identity before update or delete on public.invitations
for each row execute function private.guard_invitation_identity();

create function private.guard_template_identity() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.id <> old.id or new.code <> old.code then
    raise exception 'Template identity and code are immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger guard_identity before update on public.templates
for each row execute function private.guard_template_identity();

create function private.guard_template_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.release_state = 'released' then
    raise exception 'Released template versions are immutable' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if new.id <> old.id or new.template_id <> old.template_id or new.version <> old.version then
    raise exception 'Template version identity is immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger guard_version before update or delete on public.template_versions
for each row execute function private.guard_template_version();

create function private.guard_invitation_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then
    if old.kind = 'published' then
      raise exception 'Published invitation versions are immutable' using errcode = '23514';
    end if;
    if tg_op = 'DELETE' then return old; end if;
    if new.id <> old.id or new.invitation_id <> old.invitation_id or new.sequence <> old.sequence then
      raise exception 'Invitation version identity is immutable' using errcode = '23514';
    end if;
  elsif new.kind <> 'draft' then
    raise exception 'Create a draft before publishing' using errcode = '23514';
  end if;

  if new.kind = 'published' then
    -- This is an integrity guard, not a cloning/publishing service.
    perform 1 from public.template_versions
      where id = new.template_version_id and release_state = 'released' for share;
    if not found then
      raise exception 'Published invitations require a released template version' using errcode = '23514';
    end if;
    if new.primary_event_key is null then
      raise exception 'Published invitations require a primary event' using errcode = '23514';
    end if;
    -- Lock referenced assets so readiness cannot race the transition.
    perform a.id from public.media_assets a
      join public.section_media m on m.asset_id = a.id
      where m.version_id = new.id for share of a;
    if exists (
      select 1 from public.section_media m join public.media_assets a on a.id = m.asset_id
      where m.version_id = new.id and a.readiness <> 'ready'
    ) then
      raise exception 'Published media must be ready' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
create trigger guard_version before insert or update or delete on public.invitation_versions
for each row execute function private.guard_invitation_version();

create function private.guard_version_child() returns trigger
language plpgsql set search_path = '' as $$
declare
  parent_id uuid;
  parent_kind text;
begin
  if tg_op = 'DELETE' then parent_id := old.version_id;
  else parent_id := new.version_id;
  end if;
  if tg_op = 'UPDATE' and (new.id <> old.id or new.version_id <> old.version_id) then
    raise exception 'Version-owned rows cannot be moved; copy them into a new draft' using errcode = '23514';
  end if;
  -- Serializes child edits against the parent's draft-to-published transition.
  select kind into parent_kind from public.invitation_versions where id = parent_id for update;
  if not found then
    -- Deleting a draft parent may cascade after that parent is gone.
    if tg_op = 'DELETE' then return old; end if;
    raise exception 'Missing invitation version' using errcode = '23503';
  end if;
  if parent_kind <> 'draft' then
    raise exception 'Published invitation content is immutable' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create function private.guard_media_asset() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.readiness = 'ready' then
    raise exception 'Ready media assets are immutable; upload a new asset' using errcode = '23514';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if new.id <> old.id or new.invitation_id <> old.invitation_id or new.private_source_key <> old.private_source_key then
    raise exception 'Media identity is immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger guard_asset before update or delete on public.media_assets
for each row execute function private.guard_media_asset();

create function private.reject_mutation() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'This record is append-only' using errcode = '23514';
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['invitation_sections', 'people', 'venues', 'events', 'section_events', 'section_media', 'section_text_items', 'rsvp_settings'] loop
    execute format('create trigger guard_content before insert or update or delete on public.%I for each row execute function private.guard_version_child()', t);
  end loop;
  foreach t in array array['invitation_versions', 'events'] loop
    execute format('create trigger validate_timezone before insert or update on public.%I for each row execute function private.check_timezone()', t);
  end loop;
  foreach t in array array['payments', 'publish_requests', 'audit_events'] loop
    execute format('create trigger append_only before update or delete on public.%I for each row execute function private.reject_mutation()', t);
  end loop;
  foreach t in array array['profiles', 'customers', 'templates', 'template_versions', 'invitations', 'invitation_versions', 'invitation_sections', 'people', 'venues', 'events', 'section_events', 'media_assets', 'section_media', 'section_text_items', 'rsvp_settings', 'invitation_operations', 'cache_outbox'] loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function private.touch_updated_at()', t);
  end loop;
  foreach t in array array['profiles', 'customers', 'templates', 'template_versions', 'invitations', 'invitation_versions', 'invitation_sections', 'people', 'venues', 'events', 'section_events', 'media_assets', 'section_media', 'section_text_items', 'rsvp_settings', 'rsvps', 'invitation_operations', 'payments', 'publish_requests', 'audit_events', 'cache_outbox'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', t);
    -- Server service role still obeys integrity triggers; never grant TRUNCATE.
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end;
$$;

-- No callable public RPCs, client policies, or client data grants in Phase 3.
revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on all functions in schema private to service_role;

commit;
