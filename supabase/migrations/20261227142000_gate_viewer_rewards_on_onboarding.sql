create or replace function private.credit_viewer_reward_from_valid_view()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_reward numeric(18,6) := 0.010000;
  v_view_id bigint;
begin
  if new.is_short is not true then return new; end if;
  if not exists (
    select 1 from private.viewer_reward_onboarding o
    where o.user_id=new.viewer_id and o.completed_at is not null
  ) then return new; end if;

  insert into private.viewer_reward_valid_views
    (source_event_id,user_id,reel_id,watch_duration,viewed_at,reward_amount)
  values
    (new.id,new.viewer_id,new.video_id,new.watched_seconds,new.created_at,v_reward)
  on conflict do nothing
  returning id into v_view_id;
  if v_view_id is null then return new; end if;

  insert into private.viewer_reward_wallets(user_id,on_hold_balance,lifetime_earned)
  values(new.viewer_id,v_reward,v_reward)
  on conflict(user_id) do update set
    on_hold_balance=private.viewer_reward_wallets.on_hold_balance+excluded.on_hold_balance,
    lifetime_earned=private.viewer_reward_wallets.lifetime_earned+excluded.lifetime_earned,
    updated_at=now();

  insert into private.viewer_reward_ledger
    (user_id,entry_type,amount,source_view_id,idempotency_key,description)
  values(new.viewer_id,'earning_hold',v_reward,v_view_id,'viewer-view:'||new.id::text,'Valid Reel view reward held for verification')
  on conflict(idempotency_key) do nothing;
  return new;
end;
$$;
revoke all on function private.credit_viewer_reward_from_valid_view() from public,anon,authenticated;
