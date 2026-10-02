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
  root uuid; value jsonb; before_count integer; old_version uuid; new_version uuid; pinned uuid;
  legacy_customer uuid; legacy_value jsonb;
begin
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft(%L,null,null,%L)', '00000000-0000-0000-0000-000000000602',payload), '42501');
  root := public.admin_save_invitation_draft(actor,null,null,payload);
  if (select customer_id from public.invitations where id = root) is not null
    or (select count(*) from public.customers) <> 0 then raise exception 'Creation requires a customer'; end if;
  set constraints all immediate;
  set constraints all deferred;
  value := public.admin_invitation_draft(actor,root);
  if value->>'templateId' <> 'ivory-botanical' or value->>'templateVersion' <> '1' or value->>'editCounter' <> '1'
    or jsonb_array_length(value->'people') <> 2 or jsonb_array_length(value->'sections') <> 6 then
    raise exception 'Creation/pinning failed'; end if;
  select count(*) into before_count from public.customers;
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft(%L,null,null,%L)',actor,payload), '23505');
  if (select count(*) from public.customers) <> before_count then raise exception 'Save created a customer'; end if;
  if value ? 'customer' or value ? 'phone' or value ? 'email' then raise exception 'Read exposes contacts'; end if;
  if public.admin_invitation_list(actor,0)->0->>'title' <> 'Test One and Test Two'
    or public.admin_invitation_list(actor,0)->0 ? 'customer_name' then raise exception 'List requires customer data'; end if;
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft(%L,null,null,%L)',actor,payload || '{"slug":"contacts-denied","phone":"1234567890"}'), '22023');
  perform pg_temp.expect_error(format('update public.invitations set customer_id=%L where id=%L',gen_random_uuid(),root), '23503');
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft(%L,null,null,%L)',actor,payload || '{"slug":"admin"}'), '22023');
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft(%L,null,null,%L)',actor,payload || '{"slug":"wrong-template","templateVersion":2}'), '22023');
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft(%L,%L,0,%L)',actor,root,payload), '40001');
  perform public.admin_save_invitation_draft(actor,root,1,jsonb_set(payload,'{sections,1,enabled}','false') || '{"person1":"Edited One"}');
  value := public.admin_invitation_draft(actor,root);
  if value->>'editCounter' <> '2' or value->'people'->0->>'name' <> 'Edited One'
    or (value->'sections'->1->>'enabled')::boolean then raise exception 'Update failed'; end if;
  -- Two editors loaded counter 1: the first save above wins, the stale save cannot overwrite it.
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft(%L,%L,1,%L)',actor,root,payload || '{"person1":"Stale overwrite"}'), '40001');
  if public.admin_invitation_draft(actor,root) <> value then raise exception 'Stale save overwrote the draft'; end if;
  perform pg_temp.expect_error(format('select public.admin_save_invitation_draft_http(%L,%L,1,%L)',actor,root,payload || '{"person1":"Stale HTTP overwrite"}'), 'PT409');
  if public.admin_invitation_draft(actor,root) <> value then raise exception 'Stale HTTP save overwrote the draft'; end if;
  if jsonb_array_length(public.admin_invitation_list(actor,0)) < 1 then raise exception 'List failed'; end if;
  perform pg_temp.expect_error(format('select public.admin_invitation_draft(%L,%L)', '00000000-0000-0000-0000-000000000602',root), '42501');

  -- Existing customer-linked invitations remain editable without reading or changing contacts.
  insert into public.customers(name,phone,email) values ('Historical customer','1234567890','legacy@example.invalid') returning id into legacy_customer;
  update public.invitations set customer_id=legacy_customer where id=root;
  select to_jsonb(c) into legacy_value from public.customers c where id=legacy_customer;
  perform public.admin_save_invitation_draft_http(actor,root,2,payload || '{"person1":"Edited One"}');
  if (select to_jsonb(c) from public.customers c where id=legacy_customer) <> legacy_value
    or (select customer_id from public.invitations where id=root) <> legacy_customer then raise exception 'Historical customer changed'; end if;
  if public.admin_invitation_draft(actor,root) ? 'customer' then raise exception 'Historical contacts exposed'; end if;

  -- Test-only published history plus a separate active draft. Exercise the foundation guards independently of the publish RPC.
  select draft_version_id into old_version from public.invitations where id = root;
  select template_version_id into pinned from public.invitation_versions where id = old_version;
  update public.template_versions set release_state = 'released', manifest_checksum = 'test-only' where id = pinned and release_state = 'draft';
  update public.invitation_versions set kind = 'published', published_at = now() where id = old_version;
  update public.invitations set draft_version_id = null, published_version_id = old_version, lifecycle_state = 'published' where id = root;
  insert into public.invitation_versions(invitation_id,sequence,template_version_id,created_by)
    values(root,2,pinned,actor) returning id into new_version;
  update public.invitations set draft_version_id = new_version where id = root;
  perform public.admin_save_invitation_draft(actor,root,0,payload || '{"person1":"New draft name"}');
  if (select display_name from public.people where version_id = old_version and person_key = 'person-1') <> 'Edited One'
    or (select published_version_id from public.invitations where id = root) <> old_version then
    raise exception 'Published content changed'; end if;
  set constraints all immediate;
end;
$$;
reset role;
set local role anon;
select pg_temp.expect_error('select public.admin_invitation_list(''00000000-0000-0000-0000-000000000601'',0)', '42501');
select pg_temp.expect_error('select public.admin_save_invitation_draft(null,null,null,''{}'')', '42501');
select pg_temp.expect_error('select public.admin_save_invitation_draft_http(null,null,null,''{}'')', '42501');
reset role;
set local role authenticated;
select pg_temp.expect_error('select public.admin_invitation_list(''00000000-0000-0000-0000-000000000601'',0)', '42501');
select pg_temp.expect_error('select public.admin_save_invitation_draft(null,null,null,''{}'')', '42501');
select pg_temp.expect_error('select public.admin_save_invitation_draft_http(null,null,null,''{}'')', '42501');
reset role;
rollback;
