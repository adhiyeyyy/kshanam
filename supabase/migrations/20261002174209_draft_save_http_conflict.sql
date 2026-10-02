begin;

-- PostgREST 14 retries 40001 indefinitely. Keep the core SQL contract and
-- translate only its intentional optimistic conflict at the HTTP boundary.
create function public.admin_save_invitation_draft_http(
  actor uuid, invitation uuid, expected_counter bigint, payload jsonb
) returns uuid
language plpgsql security invoker set search_path = '' as $$
begin
  return public.admin_save_invitation_draft(actor, invitation, expected_counter, payload);
exception when serialization_failure then
  if sqlerrm <> 'Draft changed; reload before saving' then raise; end if;
  raise sqlstate 'PT409' using message = 'Draft changed; reload before saving';
end;
$$;

revoke all on function public.admin_save_invitation_draft_http(uuid, uuid, bigint, jsonb)
  from public, anon, authenticated;
grant execute on function public.admin_save_invitation_draft_http(uuid, uuid, bigint, jsonb)
  to service_role;

commit;
