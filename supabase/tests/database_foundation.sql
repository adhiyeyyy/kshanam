-- Run with psql -X -v ON_ERROR_STOP=1 against a disposable migrated database.
-- Fixtures are transaction-local and rolled back; this is not a seed file.
begin;

create function pg_temp.expect_error(statement text, expected_state text) returns void
language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate = expected_state then return; end if;
    raise exception 'Expected SQLSTATE %, got %: %', expected_state, sqlstate, sqlerrm;
  end;
  raise exception 'Expected SQLSTATE %, but statement succeeded: %', expected_state, statement;
end;
$$;

-- Test the same non-owner server role future application operations will use.
set local role service_role;
do $$
declare
  customer uuid := gen_random_uuid();
  template uuid := gen_random_uuid();
  tv uuid := gen_random_uuid();
  tv2 uuid := gen_random_uuid();
  invitation uuid := gen_random_uuid();
  other_invitation uuid := gen_random_uuid();
  v1 uuid := gen_random_uuid();
  v2 uuid := gen_random_uuid();
  other_version uuid := gen_random_uuid();
  asset uuid := gen_random_uuid();
  other_asset uuid := gen_random_uuid();
  child_table text;
begin
  insert into public.customers(id, name) values (customer, 'Transaction-only test customer');
  insert into public.templates(id, code, name, category) values (template, 'test-only', 'Test only', 'test');
  insert into public.template_versions(id, template_id, version, data_schema_version, renderer_key)
    values (tv, template, 1, 1, 'test/v1'), (tv2, template, 2, 1, 'test/v2');
  perform pg_temp.expect_error(format('insert into public.template_versions(template_id,version,data_schema_version,renderer_key) values (%L,1,1,''duplicate'')', template), '23505');
  insert into public.invitations(id, customer_id, slug) values
    (invitation, customer, 'test-wedding'), (other_invitation, customer, 'other-test-wedding');
  perform pg_temp.expect_error(format('delete from public.customers where id=%L', customer), '23503');
  perform pg_temp.expect_error(format('update public.invitations set slug=''renamed'' where id=%L', invitation), '23514');
  perform pg_temp.expect_error(format('insert into public.invitations(customer_id,slug) values (%L,''test-wedding'')', customer), '23505');
  perform pg_temp.expect_error(format('insert into public.invitations(customer_id,slug) values (%L,''Bad Slug'')', customer), '23514');

  insert into public.invitation_versions(id, invitation_id, sequence, template_version_id) values
    (v1, invitation, 1, tv), (other_version, other_invitation, 1, tv);
  update public.invitations set draft_version_id=v1 where id=invitation;
  update public.invitations set draft_version_id=other_version where id=other_invitation;
  set constraints all immediate;
  perform pg_temp.expect_error(format('update public.invitations set draft_version_id=%L where id=%L', other_version, invitation), '23503');
  perform pg_temp.expect_error(format('update public.invitations set published_version_id=%L where id=%L', v1, invitation), '23503');
  perform pg_temp.expect_error(format('insert into public.invitation_versions(invitation_id,sequence,template_version_id) values (%L,2,%L)', invitation, tv), '23505');
  perform pg_temp.expect_error(format('update public.invitation_versions set timezone=''not-a-timezone'' where id=%L', v1), '23514');

  insert into public.invitation_sections(version_id, section_key, type, position) values (v1, 'hero', 'hero', 0);
  insert into public.people(version_id, person_key, role, display_name, position) values (v1, 'partner-a', 'partner', 'Original name', 0);
  insert into public.venues(version_id, venue_key, name, address) values (v1, 'main', 'Venue', 'Address'), (other_version, 'foreign', 'Other', 'Address');
  perform pg_temp.expect_error(format('insert into public.events(version_id,event_key,title,event_type,start_at,venue_key,position) values (%L,''bad'',''Bad'',''wedding'',now(),''foreign'',0)', v1), '23503');
  insert into public.events(version_id, event_key, title, event_type, start_at, venue_key, position)
    values (v1, 'wedding', 'Wedding', 'wedding', '2030-01-01T12:00:00Z', 'main', 0);
  update public.invitation_versions set primary_event_key='wedding' where id=v1;
  insert into public.section_events(version_id, section_key, event_key, position) values (v1, 'hero', 'wedding', 0);
  insert into public.section_text_items(version_id, section_key, item_key, position, body) values (v1, 'hero', 'welcome', 0, 'Welcome');
  insert into public.rsvp_settings(version_id) values (v1);
  insert into public.media_assets(id, invitation_id, private_source_key, kind, mime_type, bytes) values
    (asset, invitation, 'test/private', 'image', 'image/webp', 100),
    (other_asset, other_invitation, 'test/other', 'image', 'image/webp', 100);
  perform pg_temp.expect_error(format('insert into public.section_media(invitation_id,version_id,section_key,asset_id,role,position) values (%L,%L,''hero'',%L,''hero'',0)', invitation, v1, other_asset), '23503');
  insert into public.section_media(invitation_id, version_id, section_key, asset_id, role, position) values (invitation, v1, 'hero', asset, 'hero', 0);

  set constraints all deferred;
  perform pg_temp.expect_error(format('update public.invitation_versions set kind=''published'',published_at=now() where id=%L', v1), '23514');
  update public.template_versions set release_state='released', manifest_checksum='test-checksum' where id=tv;
  perform pg_temp.expect_error(format('update public.invitation_versions set kind=''published'',published_at=now() where id=%L', v1), '23514');
  update public.media_assets set readiness='ready', public_key='test/public' where id=asset;
  update public.invitation_versions set kind='published', published_at=now() where id=v1;
  update public.invitations set draft_version_id=null, published_version_id=v1, lifecycle_state='published' where id=invitation;
  set constraints all immediate;

  perform pg_temp.expect_error(format('update public.invitation_versions set title=''Changed'' where id=%L', v1), '23514');
  perform pg_temp.expect_error(format('delete from public.invitation_versions where id=%L', v1), '23514');
  perform pg_temp.expect_error(format('update public.template_versions set renderer_key=''changed'' where id=%L', tv), '23514');
  perform pg_temp.expect_error(format('delete from public.template_versions where id=%L', tv), '23514');
  perform pg_temp.expect_error(format('update public.media_assets set public_key=''changed'' where id=%L', asset), '23514');
  foreach child_table in array array['invitation_sections','people','venues','events','section_events','section_media','section_text_items','rsvp_settings'] loop
    perform pg_temp.expect_error(format('delete from public.%I where version_id=%L', child_table, v1), '23514');
    perform pg_temp.expect_error(format('update public.%I set updated_at=now() where version_id=%L', child_table, v1), '23514');
  end loop;
  perform pg_temp.expect_error(format('insert into public.people(version_id,person_key,role,display_name,position) values (%L,''late'',''host'',''Late addition'',1)', v1), '23514');

  -- A new editable revision shares logical keys but never rows with history.
  insert into public.invitation_versions(id, invitation_id, sequence, template_version_id) values (v2, invitation, 2, tv);
  update public.invitations set draft_version_id=v2 where id=invitation;
  insert into public.people(version_id, person_key, role, display_name, position) values (v2, 'partner-a', 'partner', 'Draft name', 0);
  insert into public.venues(version_id, venue_key, name, address) values (v2, 'main', 'Draft venue', 'Address');
  insert into public.events(version_id, event_key, title, event_type, start_at, venue_key, position)
    values (v2, 'wedding', 'Draft wedding', 'wedding', '2030-01-01T12:00:00Z', 'main', 0);
  update public.invitation_versions set primary_event_key='wedding' where id=v2;
  insert into public.invitation_sections(version_id, section_key, type, position) values (v2, 'hero', 'hero', 0);
  insert into public.section_events(version_id, section_key, event_key, position) values (v2, 'hero', 'wedding', 0);
  insert into public.section_media(invitation_id, version_id, section_key, asset_id, role, position)
    values (invitation, v2, 'hero', asset, 'hero', 0);
  update public.people set display_name='Edited draft name' where version_id=v2;
  assert (select display_name from public.people where version_id=v1) = 'Original name';
  assert (select published_version_id from public.invitations where id=invitation) = v1;
  assert (select template_version_id from public.invitation_versions where id=v1) = tv;
  perform pg_temp.expect_error(format('update public.people set version_id=%L where version_id=%L', v2, v1), '23514');
  perform pg_temp.expect_error(format('update public.invitation_versions set sequence=1 where id=%L', v2), '23514');
  perform pg_temp.expect_error(format('delete from public.invitations where id=%L', invitation), '23514');

  insert into public.rsvps(invitation_id, viewed_version_id, request_id, guest_name, attendance, party_size)
    values (invitation, v1, gen_random_uuid(), 'Guest', 'attending', 2);
  perform pg_temp.expect_error(format('insert into public.rsvps(invitation_id,viewed_version_id,request_id,guest_name,attendance,party_size) values (%L,%L,gen_random_uuid(),''Guest'',''attending'',2)', invitation, other_version), '23503');
  perform pg_temp.expect_error(format('insert into public.rsvps(invitation_id,request_id,guest_name,attendance,party_size) values (%L,gen_random_uuid(),''Guest'',''declined'',2)', invitation), '23514');
  perform pg_temp.expect_error(format('insert into public.rsvps(invitation_id,request_id,guest_name,attendance,party_size) values (%L,gen_random_uuid(),''Guest'',''attending'',101)', invitation), '23514');
  insert into public.payments(invitation_id, kind, amount_minor, currency, method, occurred_at) values (invitation, 'receipt', 100000, 'INR', 'manual', now());
  perform pg_temp.expect_error(format('update public.payments set amount_minor=1 where invitation_id=%L', invitation), '23514');
  -- Deleting a cleared, unreferenced draft cascades its children.
  set constraints all deferred;
  update public.invitations set draft_version_id=null where id=invitation;
  delete from public.invitation_versions where id=v2;
  set constraints all immediate;
  assert not exists (select 1 from public.people where version_id=v2);
  assert not exists (select 1 from public.events where version_id=v2);
  assert not exists (select 1 from public.section_media where version_id=v2);
end;
$$;
reset role;

do $$
declare t record;
begin
  for t in select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' loop
    assert t.relrowsecurity, 'RLS must be enabled on every application table';
    assert not has_table_privilege('anon', format('public.%I',t.relname), 'SELECT');
    assert not has_table_privilege('authenticated', format('public.%I',t.relname), 'INSERT');
    assert not has_table_privilege('service_role', format('public.%I',t.relname), 'TRUNCATE');
  end loop;
  assert not exists (select 1 from pg_policies where schemaname='public');
end;
$$;

-- Even accidental client grants cannot bypass default-deny RLS.
grant select, insert on all tables in schema public to anon, authenticated;
set local role anon;
do $$
declare t record; rows_seen bigint;
begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('select count(*) from public.%I',t.tablename) into rows_seen;
    assert rows_seen=0, 'Anonymous reads must return no records';
  end loop;
  perform pg_temp.expect_error('insert into public.customers(name) values (''Denied'')', '42501');
end;
$$;
reset role;
set local role authenticated;
do $$
begin
  assert (select count(*) from public.customers)=0;
  assert (select count(*) from public.invitation_versions)=0;
  perform pg_temp.expect_error('insert into public.customers(name) values (''Denied'')', '42501');
end;
$$;
reset role;
rollback;
\echo 'Database foundation checks passed; fixtures rolled back.'
