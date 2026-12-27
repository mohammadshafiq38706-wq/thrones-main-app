-- THRONES Partner Program: qualified view rewards, pending verification, wallet reads.
-- The existing view ledger remains the source of qualified events. Client-reported playback
-- is treated as pending until a trusted server-side verifier approves the reward.

alter table public.thrones_reward_wallets
  add column if not exists pending_balance numeric not null default 0
  check (pending_balance >= 0);

alter table public.thrones_reward_ledger
  add column if not exists verification_status text not null default 'verified'
  check (verification_status in ('pending','verified','rejected'));

create or replace function private.credit_thrones_partner_rewards(p_event_id bigint)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_viewer uuid; v_video uuid; v_creator uuid; v_is_short boolean;
  v_rate numeric; v_amount numeric; v_enabled boolean; v_inserted integer;
begin
  select e.viewer_id,e.video_id,e.is_short,v.user_id
    into v_viewer,v_video,v_is_short,v_creator
  from private.video_view_events e join public.videos v on v.id=e.video_id
  where e.id=p_event_id;
  if v_viewer is null or v_creator is null then return; end if;

  if v_is_short and exists(select 1 from public.thrones_partner_applications a where a.user_id=v_viewer and a.status='approved') then
    select c.reward_per_1000_valid_views,c.enabled into v_rate,v_enabled
    from public.thrones_reward_program_config c where c.program_key='viewer_rewards';
    if coalesce(v_enabled,false) and coalesce(v_rate,0)>0 then
      v_amount:=v_rate/1000;
      insert into public.thrones_reward_wallets(user_id,wallet_type) values(v_viewer,'viewer_rewards')
      on conflict(user_id,wallet_type) do nothing;
      insert into public.thrones_reward_ledger(user_id,wallet_type,entry_type,amount,source_video_id,source_view_event_id,idempotency_key,description,verification_status)
      values(v_viewer,'viewer_rewards','reward_credit',v_amount,v_video,p_event_id,'view_event:'||p_event_id::text,'Short view reward · awaiting server validation','pending')
      on conflict(wallet_type,idempotency_key) do nothing;
      get diagnostics v_inserted=row_count;
      if v_inserted>0 then
        update public.thrones_reward_wallets set pending_balance=pending_balance+v_amount,updated_at=now()
        where user_id=v_viewer and wallet_type='viewer_rewards';
      end if;
    end if;
  end if;

  if exists(select 1 from public.thrones_partner_applications a where a.user_id=v_creator and a.status='approved') then
    select c.reward_per_1000_valid_views,c.enabled into v_rate,v_enabled
    from public.thrones_reward_program_config c where c.program_key='creator_earnings';
    if coalesce(v_enabled,false) and coalesce(v_rate,0)>0 then
      v_amount:=v_rate/1000;
      insert into public.thrones_reward_wallets(user_id,wallet_type) values(v_creator,'creator_earnings')
      on conflict(user_id,wallet_type) do nothing;
      insert into public.thrones_reward_ledger(user_id,wallet_type,entry_type,amount,source_video_id,source_view_event_id,idempotency_key,description,verification_status)
      values(v_creator,'creator_earnings','reward_credit',v_amount,v_video,p_event_id,'view_event:'||p_event_id::text,'Creator view earning · awaiting server validation','pending')
      on conflict(wallet_type,idempotency_key) do nothing;
      get diagnostics v_inserted=row_count;
      if v_inserted>0 then
        update public.thrones_reward_wallets set pending_balance=pending_balance+v_amount,updated_at=now()
        where user_id=v_creator and wallet_type='creator_earnings';
      end if;
    end if;
  end if;
end;
$$;
revoke all on function private.credit_thrones_partner_rewards(bigint) from public,anon,authenticated;

create or replace function public.record_video_view(p_video_id uuid,p_watched_seconds numeric,p_duration_seconds numeric,p_current_time_seconds numeric)
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare
  v_viewer_id uuid:=auth.uid(); v_owner_id uuid; v_is_short boolean;
  v_inserted integer; v_event_id bigint;
begin
  if v_viewer_id is null or p_video_id is null or p_watched_seconds is null or p_duration_seconds is null
    or p_current_time_seconds is null or p_duration_seconds<=0 or p_watched_seconds<=0
    or p_watched_seconds>p_duration_seconds*1.5 or p_current_time_seconds<0
    or p_current_time_seconds>p_duration_seconds+2 then return false; end if;

  select v.user_id,coalesce(v.is_short,false) into v_owner_id,v_is_short
  from public.videos v where v.id=p_video_id and v.status='published';

  if v_owner_id is null or v_owner_id=v_viewer_id or not public.can_view_video(p_video_id) then return false; end if;
  if v_is_short then
    if p_watched_seconds<p_duration_seconds*0.90 or p_current_time_seconds<p_duration_seconds*0.90 then return false; end if;
  else
    if p_watched_seconds<15 then return false; end if;
  end if;

  insert into private.video_view_events(video_id,viewer_id,viewed_on,watched_seconds,duration_seconds,is_short)
  values(p_video_id,v_viewer_id,(timezone('utc',now()))::date,p_watched_seconds,p_duration_seconds,v_is_short)
  on conflict(video_id,viewer_id,viewed_on) do nothing returning id into v_event_id;
  get diagnostics v_inserted=row_count;
  if v_inserted=0 then return false; end if;

  perform pg_catalog.set_config('thrones.allow_view_count_update','on',true);
  update public.videos set views=coalesce(views,0)+1 where id=p_video_id;
  perform private.credit_thrones_partner_rewards(v_event_id);
  return true;
end;
$function$;
revoke execute on function public.record_video_view(uuid,numeric,numeric,numeric) from anon;
grant execute on function public.record_video_view(uuid,numeric,numeric,numeric) to authenticated;

create or replace function public.get_thrones_partner_status()
returns text language sql security definer set search_path = ''
as $$ select a.status from public.thrones_partner_applications a where a.user_id=auth.uid() limit 1; $$;
revoke all on function public.get_thrones_partner_status() from public,anon;
grant execute on function public.get_thrones_partner_status() to authenticated;

drop function if exists public.get_thrones_reward_wallets();
create function public.get_thrones_reward_wallets()
returns table(wallet_type text,balance numeric,pending_balance numeric,lifetime_earned numeric,lifetime_paid numeric)
language plpgsql security definer set search_path = ''
as $$
declare v_user uuid:=auth.uid();
begin
  if v_user is null then return; end if;
  insert into public.thrones_reward_wallets(user_id,wallet_type)
  values(v_user,'viewer_rewards'),(v_user,'creator_earnings')
  on conflict(user_id,wallet_type) do nothing;
  return query select w.wallet_type,w.balance,w.pending_balance,w.lifetime_earned,w.lifetime_paid
  from public.thrones_reward_wallets w where w.user_id=v_user order by w.wallet_type;
end;
$$;
revoke all on function public.get_thrones_reward_wallets() from public,anon;
grant execute on function public.get_thrones_reward_wallets() to authenticated;

create or replace function public.get_thrones_reward_activity(p_limit integer default 40)
returns table(id uuid,wallet_type text,entry_type text,amount numeric,description text,source_video_id uuid,created_at timestamptz)
language sql security definer set search_path = ''
as $$
  select l.id,l.wallet_type,l.entry_type,l.amount,l.description,l.source_video_id,l.created_at
  from public.thrones_reward_ledger l where l.user_id=auth.uid()
  order by l.created_at desc limit greatest(1,least(coalesce(p_limit,40),100));
$$;
revoke all on function public.get_thrones_reward_activity(integer) from public,anon;
grant execute on function public.get_thrones_reward_activity(integer) to authenticated;

create or replace function public.verify_thrones_partner_reward(p_ledger_id uuid,p_approved boolean)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_entry public.thrones_reward_ledger%rowtype;
begin
  select * into v_entry from public.thrones_reward_ledger where id=p_ledger_id for update;
  if not found or v_entry.entry_type<>'reward_credit' or v_entry.verification_status<>'pending' then return false; end if;
  update public.thrones_reward_ledger
  set verification_status=case when p_approved then 'verified' else 'rejected' end,
      description=coalesce(description,'Partner reward')||case when p_approved then ' · server verified' else ' · rejected by verification' end
  where id=p_ledger_id;
  update public.thrones_reward_wallets
  set pending_balance=greatest(0,pending_balance-v_entry.amount),
      balance=case when p_approved then balance+v_entry.amount else balance end,
      lifetime_earned=case when p_approved then lifetime_earned+v_entry.amount else lifetime_earned end,
      updated_at=now()
  where user_id=v_entry.user_id and wallet_type=v_entry.wallet_type;
  return true;
end;
$$;
revoke all on function public.verify_thrones_partner_reward(uuid,boolean) from public,anon,authenticated;
grant execute on function public.verify_thrones_partner_reward(uuid,boolean) to service_role;
