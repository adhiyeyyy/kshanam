begin;
create function pg_temp.expect_error(statement text, expected_state text) returns void
language plpgsql as $$
begin
  begin execute statement;
  exception when others then
    if sqlstate = expected_state then return; end if;
    raise;
  end;
  raise exception 'Expected SQLSTATE %', expected_state;
end;
$$;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000601'),('00000000-0000-0000-0000-000000000602');
insert into public.profiles(id,display_name,active) values
  ('00000000-0000-0000-0000-000000000601','Test admin',true),('00000000-0000-0000-0000-000000000602','Inactive',false);
set local role service_role;
do $$
declare
  actor uuid := '00000000-0000-0000-0000-000000000601';
  payload jsonb := '{"slug":"test-wedding","templateId":"ivory-botanical","templateVersion":1,"locale":"en-IN","timezone":"Asia/Kolkata","person1":"Test One","person2":"Test Two","family1":"Family one","family2":"","eventTitle":"Wedding","date":"2030-11-10","time":"10:00","startAt":"2030-11-10T04:30:00Z","venueName":"Test venue","address":"Test address","mapUrl":"","welcome":"Welcome","closing":"With love","sections":[{"type":"hero","enabled":true,"order":0},{"type":"welcome","enabled":true,"order":10},{"type":"countdown","enabled":true,"order":20},{"type":"events","enabled":true,"order":30},{"type":"locations","enabled":true,"order":40},{"type":"closing","enabled":true,"order":1000}]}';
  root uuid; first_version uuid; second_version uuid; next_version uuid; pin uuid;
  first_source jsonb; source jsonb; first_result jsonb; result jsonb; counter bigint;
begin
  root := public.admin_save_invitation_draft(actor,null,null,payload);
  select draft_version_id into first_version from public.invitations where id=root;
  select template_version_id into pin from public.invitation_versions where id=first_version;
  first_source := private.invitation_render_source(first_version);
  if public.invitation_public_pointer('test-wedding') is not null
    or public.invitation_published_source(first_version) is not null
    or public.invitation_public_pointer('missing') is not null then raise exception 'Draft leaked'; end if;
  perform pg_temp.expect_error(format('select public.admin_publish_invitation(%L,%L,%L,1,%L)',
    '00000000-0000-0000-0000-000000000602',root,first_version,first_source), '42501');
  perform pg_temp.expect_error(format('select public.admin_publish_invitation(%L,%L,%L,0,%L)',actor,root,first_version,first_source), 'PT409');
  perform pg_temp.expect_error(format('select public.admin_publish_invitation(%L,%L,%L,1,%L)',actor,root,first_version,'{}'), 'PT409');
  -- Invalid saved draft is refused even with a matching projection.
  update public.invitation_sections set enabled=false where version_id=first_version and type='hero';
  source := private.invitation_render_source(first_version);
  perform pg_temp.expect_error(format('select public.admin_publish_invitation(%L,%L,%L,1,%L)',actor,root,first_version,source), '22023');
  if (select kind from public.invitation_versions where id=first_version) <> 'draft'
    or (select published_version_id from public.invitations where id=root) is not null then raise exception 'Failed publish changed state'; end if;
  update public.invitation_sections set enabled=true where version_id=first_version and type='hero';
  first_result := public.admin_publish_invitation(actor,root,first_version,1,first_source);
  if first_result->>'versionId' <> first_version::text
    or public.invitation_public_pointer('test-wedding') <> first_version
    or public.invitation_published_source(first_version) <> first_source then raise exception 'First publish failed'; end if;
  set constraints all immediate;
  set constraints all deferred;
  select draft_version_id into second_version from public.invitations where id=root;
  if second_version = first_version or (select template_version_id from public.invitation_versions where id=second_version) <> pin
    or (select edit_counter from public.invitation_versions where id=second_version) <> 2 then raise exception 'Next draft/pin/counter failed'; end if;
  if public.admin_publish_invitation(actor,root,first_version,1,null) <> first_result then raise exception 'Duplicate publish not idempotent'; end if;
  if (select count(*) from public.invitation_versions where invitation_id=root) <> 2
    or (select count(*) from public.publish_requests where invitation_id=root) <> 1 then raise exception 'Duplicate created history'; end if;
  perform pg_temp.expect_error(format('update public.invitation_versions set title=%L where id=%L','Changed',first_version), '23514');
  perform pg_temp.expect_error(format('update public.people set display_name=%L where version_id=%L','Changed',first_version), '23514');
  perform pg_temp.expect_error(format('insert into public.people(version_id,person_key,role,display_name,position) values(%L,%L,%L,%L,3)',first_version,'third','partner','Changed'), '23514');
  perform pg_temp.expect_error(format('delete from public.events where version_id=%L',first_version), '23514');
  perform public.admin_save_invitation_draft_http(actor,root,2,payload || '{"person1":"Second publication"}');
  source := private.invitation_render_source(second_version);
  if public.invitation_published_source(first_version) <> first_source then raise exception 'Draft edit changed live'; end if;
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft_http(%L,%L,1,%L)',actor,root,payload), 'PT409');
  perform pg_temp.expect_error(format('select public.admin_publish_invitation(%L,%L,%L,2,%L)',actor,root,second_version,source), 'PT409');
  -- Retired/unknown pin fails without changing existing publication.
  update public.templates set catalog_state='retired' where code='ivory-botanical';
  perform pg_temp.expect_error(format('select public.admin_publish_invitation(%L,%L,%L,3,%L)',actor,root,second_version,source), '22023');
  update public.templates set catalog_state='draft' where code='ivory-botanical';
  result := public.admin_publish_invitation(actor,root,second_version,3,source);
  if result->>'versionId' <> second_version::text or result->>'slug' <> 'test-wedding'
    or public.invitation_public_pointer('test-wedding') <> second_version
    or public.invitation_published_source(second_version) <> source
    or public.invitation_published_source(first_version) <> first_source
    or (select count(*) from public.invitation_versions where invitation_id=root and kind='published') <> 2
    or (select template_version_id from public.invitation_versions where id=second_version) <> pin then raise exception 'Republish/history failed'; end if;
  perform public.admin_publish_invitation(actor,root,first_version,1,null);
  if public.invitation_public_pointer('test-wedding') <> second_version then raise exception 'Old retry reverted pointer'; end if;
  select draft_version_id into next_version from public.invitations where id=root;
  if public.invitation_published_source(next_version) is not null then raise exception 'Next draft leaked'; end if;
  if source ?| array['id','editCounter','draftVersionId','actor','customer','operations','payments','publishedVersionId'] then raise exception 'Private projection'; end if;
  update public.invitations set lifecycle_state='unpublished' where id=root;
  if public.invitation_public_pointer('test-wedding') is not null then raise exception 'Unpublished leaked'; end if;
  set constraints all immediate;
end;
$$;
reset role;
set constraints all deferred;
-- Force an audit failure after freeze, clone and pointer writes; subtransaction must undo all of them.
create function pg_temp.fail_audit() returns trigger language plpgsql as $$
begin raise exception 'Injected audit failure' using errcode='P0001'; end; $$;
create trigger test_audit_failure before insert on public.audit_events for each row execute function pg_temp.fail_audit();
set local role service_role;
do $$
declare root uuid; draft uuid; source jsonb; actor uuid := '00000000-0000-0000-0000-000000000601'; counter bigint;
begin
  select id,draft_version_id into root,draft from public.invitations where slug='test-wedding';
  select edit_counter into counter from public.invitation_versions where id=draft;
  source := private.invitation_render_source(draft);
  perform pg_temp.expect_error(format('select public.admin_publish_invitation(%L,%L,%L,%L,%L)',actor,root,draft,counter,source), 'P0001');
  if (select kind from public.invitation_versions where id=draft) <> 'draft'
    or (select count(*) from public.invitation_versions where invitation_id=root) <> 3
    or (select count(*) from public.publish_requests where invitation_id=root) <> 2
    or (select lifecycle_state from public.invitations where id=root) <> 'unpublished' then raise exception 'Partial publish survived failure'; end if;
end; $$;
reset role;
do $$
declare role_name text; signature text;
begin
  foreach role_name in array array['anon','authenticated'] loop
    foreach signature in array array['admin_publish_invitation(uuid,uuid,uuid,bigint,jsonb)','invitation_public_pointer(text)','invitation_published_source(uuid)'] loop
      if has_function_privilege(role_name,'public.'||signature,'execute') then raise exception 'Client RPC grant'; end if;
    end loop;
  end loop;
end; $$;
rollback;
\echo 'Publishing checks passed; fixtures rolled back.'

