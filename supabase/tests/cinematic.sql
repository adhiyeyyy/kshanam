begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000603');
insert into public.profiles(id,display_name,active) values ('00000000-0000-0000-0000-000000000603','Cinematic test admin',true);
set local role service_role;
do $$
declare
 actor uuid := '00000000-0000-0000-0000-000000000603';
 payload jsonb := '{"slug": "test-cinematic", "templateId": "ivory-botanical", "templateVersion": 3, "locale": "en-IN", "timezone": "Asia/Kolkata", "person1": "Test One", "person2": "Test Two", "family1": "Family one", "family2": "", "eventTitle": "Wedding", "date": "2030-11-10", "time": "10:00", "startAt": "2030-11-10T04:30:00Z", "venueName": "Test venue", "address": "Test address", "mapUrl": "", "welcome": "Welcome", "closing": "With love", "sections": [{"type": "hero", "enabled": true, "order": 0}, {"type": "welcome", "enabled": true, "order": 10}, {"type": "countdown", "enabled": true, "order": 20}, {"type": "events", "enabled": true, "order": 30}, {"type": "locations", "enabled": true, "order": 40}, {"type": "closing", "enabled": true, "order": 1000}, {"type": "gallery", "enabled": true, "order": 50}], "story": {"opening": {"line": "Our day"}, "transportation": {"heading": "Travel", "instructions": "Shuttle at 9 AM"}}}';
 root uuid; revision uuid; next_revision uuid; source jsonb; counter bigint;
begin
 root := public.admin_save_invitation_draft(actor,null,null,payload);
 select draft_version_id into revision from public.invitations where id=root;
 source := private.invitation_render_source(revision);
 if source->'story' <> payload->'story' or source->>'templateVersion'<>'3' then raise exception 'Story projection failed'; end if;
 -- Empty placement save still exercises the shared media path; it must not downgrade v3.
 perform public.admin_save_invitation_media(actor,root,revision,1,'[]',null);
 source := private.invitation_render_source(revision);
 if source->>'templateVersion'<>'3' then raise exception 'Media downgraded v3'; end if;
 perform public.admin_publish_invitation(actor,root,revision,2,source);
 select draft_version_id into next_revision from public.invitations where id=root;
 if (select story_content from public.invitation_versions where id=next_revision) <> payload->'story' then raise exception 'Next draft lost story'; end if;
 begin
   update public.invitation_versions set story_content='{}' where id=revision;
   raise exception 'Published story changed';
 exception when check_violation then null;
 end;
 perform public.admin_save_invitation_draft(actor,root,3,payload || jsonb_build_object('story',jsonb_build_object('opening',jsonb_build_object('line','Changed draft'))));
 if public.invitation_published_source(revision) <> source then raise exception 'Draft changed live story'; end if;
 begin
   perform public.admin_save_invitation_draft(actor,root,4,payload-'story');
   raise exception 'Missing opening accepted';
 exception when invalid_parameter_value then null;
 end;
 if public.invitation_public_pointer('test-cinematic')<>revision then raise exception 'Slug pointer changed'; end if;
 set constraints all immediate;
end; $$;
reset role;
do $$ begin
 if not (select relrowsecurity from pg_class where oid='public.invitation_versions'::regclass)
   or has_table_privilege('anon','public.invitation_versions','select')
   or has_table_privilege('authenticated','public.invitation_versions','update')
   then raise exception 'Story privileges opened'; end if;
end; $$;
rollback;
\echo 'Cinematic story save, media pin, publish, copy, immutability and privacy checks passed.'
