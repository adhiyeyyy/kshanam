begin;
create function pg_temp.expect_error(statement text, expected_state text) returns void
language plpgsql as $$
begin
  begin execute statement;
  exception when others then
    if sqlstate = any(string_to_array(expected_state,',')) then return; end if;
    raise;
  end;
  raise exception 'Expected SQLSTATE %', expected_state;
end;
$$;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000801'),('00000000-0000-0000-0000-000000000802');
insert into public.profiles(id,display_name,active) values
  ('00000000-0000-0000-0000-000000000801','Test admin',true),('00000000-0000-0000-0000-000000000802','Inactive',false);
set local role service_role;
do $$
declare actor uuid := '00000000-0000-0000-0000-000000000801'; root uuid; other uuid; revision uuid; next_revision uuid;
  payload jsonb := '{"slug":"test-wedding","templateId":"ivory-botanical","templateVersion":1,"locale":"en-IN","timezone":"Asia/Kolkata","person1":"Test One","person2":"Test Two","family1":"Family one","family2":"","eventTitle":"Wedding","date":"2030-11-10","time":"10:00","startAt":"2030-11-10T04:30:00Z","venueName":"Test venue","address":"Test address","mapUrl":"","welcome":"Welcome","closing":"With love","sections":[{"type":"hero","enabled":true,"order":0},{"type":"welcome","enabled":true,"order":10},{"type":"countdown","enabled":true,"order":20},{"type":"events","enabled":true,"order":30},{"type":"locations","enabled":true,"order":40},{"type":"closing","enabled":true,"order":1000}]}'; placements jsonb := '[]'; uploaded jsonb; source jsonb; live jsonb; asset uuid;
  published_asset uuid; pubkey text; kind text; role text; counter bigint; idx integer; result jsonb;
begin
  root := public.admin_save_invitation_draft(actor,null,null,payload || '{"slug":"media-test"}');
  other := public.admin_save_invitation_draft(actor,null,null,payload || '{"slug":"media-other"}');
  select draft_version_id into revision from public.invitations where id=root;
  for idx in 0..4 loop
    asset := gen_random_uuid(); kind := case when idx=4 then 'audio' else 'image' end;
    role := case when idx=0 then 'hero' when idx=4 then 'audio' else 'gallery' end;
    uploaded := jsonb_build_object('id',asset,'path','draft/invitations/'||root::text||'/'||asset::text||case when kind='image' then '/image.webp' else '/audio.mp3' end,
      'kind',kind,'mime',case when kind='image' then 'image/webp' else 'audio/mpeg' end,'bytes',1200,
      'width',case when kind='image' then 800 end,'height',case when kind='image' then 600 end,'duration',case when kind='audio' then 10000 end,'checksum',repeat('a',64));
    insert into storage.objects(bucket_id,name) values('invitation-drafts',uploaded->>'path');
    placements := placements || jsonb_build_array(jsonb_build_object('id',asset,'role',role,'order',case when role='gallery' then idx-1 else 0 end,'alt',case when kind='image' then 'Meaningful image' else '' end,'caption','Short caption','enabled',true));
    perform public.admin_save_invitation_media(actor,root,revision,idx+1,placements,uploaded);
  end loop;
  source := private.invitation_render_source(revision);
  if source->>'templateVersion'<>'2' or jsonb_array_length(source->'media')<>5 then raise exception 'Media assignment/upgrade failed'; end if;
  perform pg_temp.expect_error(format('select public.admin_save_invitation_media(%L,%L,%L,1,%L,null)',actor,root,revision,placements),'PT409');
  perform pg_temp.expect_error(format('select public.admin_save_invitation_media(%L,%L,%L,1,%L,null)',actor,other,(select draft_version_id from public.invitations where id=other),placements),'22023');
  perform pg_temp.expect_error(format('select public.admin_save_invitation_media(%L,%L,%L,6,%L,null)',actor,root,revision,jsonb_set(placements,'{0,alt}','""')),'22023');
  -- Gallery reorder, caption and removal use version-owned placements.
  placements := jsonb_set(placements,'{1,order}','1');
  placements := jsonb_set(placements,'{2,order}','0');
  perform public.admin_save_invitation_media(actor,root,revision,6,placements,null);
  source := private.invitation_render_source(revision);
  if source->'media'->0->>'id'<>placements->2->>'id' then raise exception 'Gallery ordering failed'; end if;
  -- Missing staged copies must leave everything unchanged.
  perform pg_temp.expect_error(format('select public.admin_publish_invitation(%L,%L,%L,7,%L)',actor,root,revision,source),'22023');
  if (select v.kind from public.invitation_versions v where id=revision)<>'draft' or private.invitation_render_source(revision)<>source then raise exception 'Partial promotion survived'; end if;
  for uploaded in select * from jsonb_array_elements(source->'media') loop
    published_asset := (substr(md5(revision::text||':'||(uploaded->>'id')),1,12)||'8'||substr(md5(revision::text||':'||(uploaded->>'id')),14,3)||'a'||substr(md5(revision::text||':'||(uploaded->>'id')),18))::uuid;
    pubkey := 'published/invitations/'||root::text||'/versions/'||revision::text||'/'||published_asset::text||case when uploaded->>'kind'='image' then '/image.webp' else '/audio.mp3' end;
    insert into storage.objects(bucket_id,name) values('invitation-published',pubkey);
  end loop;
  result := public.admin_publish_invitation(actor,root,revision,7,source);
  live := public.invitation_published_source(revision);
  if live=source or jsonb_array_length(live->'media')<>5 then raise exception 'Published references not promoted'; end if;
  select draft_version_id into next_revision from public.invitations where id=root;
  if exists(select 1 from public.section_media m join public.media_assets a on a.id=m.asset_id where m.version_id=next_revision and a.readiness<>'pending') then raise exception 'Next draft lost originals'; end if;
  perform pg_temp.expect_error(format('select public.invitation_media_delivery(%L,%L,null)',next_revision,placements->0->>'id'),'42501');
end; $$;

do $$
declare actor uuid := '00000000-0000-0000-0000-000000000801'; root uuid; revision uuid; old_revision uuid; placements jsonb; source jsonb; live jsonb; uploaded jsonb; promoted uuid; pubkey text; counter bigint;
begin
  select id,draft_version_id,published_version_id into root,revision,old_revision from public.invitations where slug='media-test';
  live := public.invitation_published_source(old_revision);
  if live is null then raise exception 'First publish absent'; end if;
  select id,public_key into promoted,pubkey from public.media_assets where readiness='ready' and invitation_id=root limit 1;
  perform pg_temp.expect_error(format('update public.media_assets set bytes=1 where id=%L',promoted),'23514');
  perform pg_temp.expect_error(format('delete from public.media_assets where id=%L',promoted),'23514');
  perform pg_temp.expect_error(format('delete from storage.objects where bucket_id=%L and name=%L','invitation-published',pubkey),'23514,42501');
  perform pg_temp.expect_error(format('update storage.objects set name=%L where bucket_id=%L and name=%L','changed','invitation-published',pubkey),'23514');
  select jsonb_agg(jsonb_build_object('id',m.asset_id,'role',m.role,'order',m.position,'alt',m.alt_text,'caption',m.caption,'enabled',case when m.role='audio' then false else m.enabled end)) into placements
    from public.section_media m where m.version_id=revision and not (m.role='gallery' and m.position=2);
  select edit_counter into counter from public.invitation_versions where id=revision;
  perform public.admin_save_invitation_media(actor,root,revision,counter,placements,null);
  if public.invitation_published_source(old_revision)<>live then raise exception 'Draft edits changed live'; end if;
  source := private.invitation_render_source(revision);
  for uploaded in select * from jsonb_array_elements(source->'media') where (value->>'enabled')::boolean loop
    promoted := (substr(md5(revision::text||':'||(uploaded->>'id')),1,12)||'8'||substr(md5(revision::text||':'||(uploaded->>'id')),14,3)||'a'||substr(md5(revision::text||':'||(uploaded->>'id')),18))::uuid;
    pubkey := 'published/invitations/'||root::text||'/versions/'||revision::text||'/'||promoted::text||'/image.webp';
    insert into storage.objects(bucket_id,name) values('invitation-published',pubkey);
  end loop;
  perform public.admin_publish_invitation(actor,root,revision,counter+1,source);
  if public.invitation_public_pointer('media-test')<>revision or public.invitation_published_source(old_revision)<>live
    or jsonb_array_length(public.invitation_published_source(revision)->'media')<>3 then raise exception 'Republish/removal/audio/history failed'; end if;
  if public.invitation_media_delivery(old_revision,(live->'media'->0->>'id')::uuid,null) is null then raise exception 'Old published media unavailable'; end if;
  if public.invitation_media_delivery(old_revision,(placements->0->>'id')::uuid,null) is not null then raise exception 'Original leaked'; end if;
  if live::text like '%private_source_key%' or live::text like '%published/invitations%' then raise exception 'Storage metadata leaked'; end if;
  set constraints all immediate;
end; $$;
reset role;
do $$ declare r text; f text;
begin foreach r in array array['anon','authenticated'] loop
  foreach f in array array['admin_save_invitation_media(uuid,uuid,uuid,bigint,jsonb,jsonb)','admin_invitation_media_sources(uuid,uuid,uuid)','invitation_media_delivery(uuid,uuid,uuid)'] loop
    if has_function_privilege(r,'public.'||f,'execute') then raise exception 'Browser media RPC grant'; end if;
  end loop;
end loop; end; $$;
rollback;
\echo 'Media ownership, promotion, immutability, audio, privacy and history checks passed; fixtures rolled back.'
