create or replace function private.credit_viewer_reward_from_valid_view()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_rate numeric(18,6);
  v_enabled boolean;
  v_eligible_content text;
  v_reward numeric(18,6);
  v_view_id bigint;
begin
  select c.reward_per_1000_valid_views,c.enabled,c.eligible_content
    into v_rate,v_enabled,v_eligible_content
  from public.thrones_reward_program_config c
  where c.program_key='viewer_rewards';

  if not coalesce(v_enabled,false) then return new; end if;
  if coalesce(v_eligible_content,'') <> 'shorts' or new.is_short is not true then return new; end if;
  if coalesce(v_rate,0)<=0 or coalesce(new.duration_seconds,0)<=0 then return new; end if;
  if coalesce(new.watched_seconds,0) < new.duration_seconds*0.90 then return new; end if;
  if not exists(select 1 from private.viewer_reward_onboarding o
                where o.user_id=new.viewer_id and o.completed_at is not null) then return new; end if;

  v_reward:=round(v_rate/1000,6);
  if v_reward<=0 then return new; end if;

  insert into private.viewer_reward_valid_views
    (source_event_id,user_id,reel_id,watch_duration,viewed_at,reward_amount)
  values(new.id,new.viewer_id,new.video_id,new.watched_seconds,new.created_at,v_reward)
  on conflict(source_event_id) do nothing returning id into v_view_id;
  if v_view_id is null then return new; end if;

  insert into private.viewer_reward_wallets(user_id,on_hold_balance,lifetime_earned)
  values(new.viewer_id,v_reward,v_reward)
  on conflict(user_id) do update set
    on_hold_balance=private.viewer_reward_wallets.on_hold_balance+excluded.on_hold_balance,
    lifetime_earned=private.viewer_reward_wallets.lifetime_earned+excluded.lifetime_earned,
    updated_at=now();

  insert into private.viewer_reward_ledger
    (user_id,entry_type,amount,source_view_id,idempotency_key,description)
  values(new.viewer_id,'earning_hold',v_reward,v_view_id,
    'viewer-view:'||new.id::text,
    'Valid Reel view reward held for fraud and payout readiness review')
  on conflict(idempotency_key) do nothing;
  return new;
end;
$$;

update public.thrones_reward_program_config
set reward_per_1000_valid_views=10,eligible_content='shorts',
    minimum_withdrawal=3000,enabled=false,updated_at=now()
where program_key='viewer_rewards';
