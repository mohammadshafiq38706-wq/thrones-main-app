-- THRONES owner-audited user moderation foundation.
-- Account enforcement in Supabase Auth and the Main App is staged separately;
-- this migration stores the authoritative moderation state and immutable audit event.

create table if not exists admin_private.user_account_moderation (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'active'
    check (status in ('active','restricted','suspended','banned')),
  reason text,
  expires_at timestamptz,
  updated_by uuid,
  updated_at timestamptz not null default pg_catalog.now(),
  constraint user_account_moderation_reason_len
    check (reason is null or pg_catalog.length(reason) between 1 and 500),
  constraint user_account_moderation_expiry
    check ((status = 'suspended' and expires_at is not null) or (status <> 'suspended' and expires_at is null))
);

alter table admin_private.user_account_moderation enable row level security;
revoke all on table admin_private.user_account_moderation from public, anon, authenticated;
grant all on table admin_private.user_account_moderation to service_role;

create or replace function admin_private.apply_user_moderation(
  p_user_id uuid,
  p_action text,
  p_expected_status text,
  p_reason text,
  p_expires_at timestamptz,
  p_actor uuid
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_current text;
  v_next text;
  v_now timestamptz := pg_catalog.now();
begin
  if p_actor is distinct from '2cf9f9eb-ef62-470c-890b-a7f38ac10d0f'::uuid then
    raise exception 'Owner authorization required';
  end if;
  if p_user_id is null
     or p_action not in ('restrict','suspend','unsuspend','permanent_ban','unban')
     or p_expected_status not in ('active','restricted','suspended','banned')
     or p_reason is null
     or pg_catalog.length(pg_catalog.btrim(p_reason)) < 5
     or pg_catalog.length(p_reason) > 500 then
    raise exception 'Invalid moderation input';
  end if;
  if p_action = 'suspend' and (p_expires_at is null or p_expires_at <= v_now) then
    raise exception 'Suspension expiry must be in the future';
  end if;
  if p_action <> 'suspend' and p_expires_at is not null then
    raise exception 'Expiry is only valid for temporary suspension';
  end if;

  select m.status into v_current
    from admin_private.user_account_moderation m
    where m.user_id = p_user_id
    for update;
  v_current := coalesce(v_current, 'active');

  if v_current <> p_expected_status then
    raise exception 'Moderation state changed; refresh before retrying';
  end if;

  v_next := case p_action
    when 'restrict' then 'restricted'
    when 'suspend' then 'suspended'
    when 'permanent_ban' then 'banned'
    when 'unsuspend' then 'active'
    when 'unban' then 'active'
  end;

  if p_action = 'unsuspend' and v_current not in ('restricted','suspended') then
    raise exception 'Only restricted or suspended accounts can be restored';
  end if;
  if p_action = 'unban' and v_current <> 'banned' then
    raise exception 'Only permanently banned accounts can be unbanned';
  end if;
  if p_action in ('restrict','suspend','permanent_ban') and v_current = 'banned' then
    raise exception 'Permanently banned account must be unbanned first';
  end if;

  insert into admin_private.user_account_moderation
    (user_id,status,reason,expires_at,updated_by,updated_at)
  values
    (p_user_id,v_next,pg_catalog.btrim(p_reason),p_expires_at,p_actor,v_now)
  on conflict (user_id) do update set
    status=excluded.status,
    reason=excluded.reason,
    expires_at=excluded.expires_at,
    updated_by=excluded.updated_by,
    updated_at=excluded.updated_at;

  insert into admin_private.audit_logs
    (actor_user_id,actor_role,action_key,department,target_type,target_id,outcome,metadata,created_at)
  values
    (p_actor,'main_owner','user_moderation_' || p_action,'users','user',p_user_id::text,'success',
     pg_catalog.jsonb_build_object(
       'from',v_current,'to',v_next,'reason',pg_catalog.btrim(p_reason),
       'expiresAt',p_expires_at,'source','thrones-admin-control-center'
     ),v_now);

  return pg_catalog.jsonb_build_object(
    'success',true,'userId',p_user_id,'action',p_action,
    'previousStatus',v_current,'status',v_next,'expiresAt',p_expires_at,
    'auditRecorded',true,'updatedAt',v_now
  );
end;
$function$;

revoke all on function admin_private.apply_user_moderation(uuid,text,text,text,timestamptz,uuid) from public, anon, authenticated;
grant execute on function admin_private.apply_user_moderation(uuid,text,text,text,timestamptz,uuid) to service_role;

create or replace function public.admin_apply_user_moderation(
  p_user_id uuid,
  p_action text,
  p_expected_status text,
  p_reason text,
  p_expires_at timestamptz,
  p_actor uuid
) returns jsonb
language sql
security definer
set search_path = ''
as $function$
  select admin_private.apply_user_moderation(
    p_user_id,p_action,p_expected_status,p_reason,p_expires_at,p_actor
  );
$function$;

revoke all on function public.admin_apply_user_moderation(uuid,text,text,text,timestamptz,uuid) from public, anon, authenticated;
grant execute on function public.admin_apply_user_moderation(uuid,text,text,text,timestamptz,uuid) to service_role;

create or replace function public.admin_get_user_moderation(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select pg_catalog.jsonb_build_object(
    'userId',p_user_id,
    'status',coalesce(m.status,'active'),
    'reason',m.reason,
    'expiresAt',m.expires_at,
    'updatedAt',m.updated_at,
    'updatedBy',m.updated_by
  )
  from (select 1) seed
  left join admin_private.user_account_moderation m on m.user_id=p_user_id;
$function$;

revoke all on function public.admin_get_user_moderation(uuid) from public, anon, authenticated;
grant execute on function public.admin_get_user_moderation(uuid) to service_role;
