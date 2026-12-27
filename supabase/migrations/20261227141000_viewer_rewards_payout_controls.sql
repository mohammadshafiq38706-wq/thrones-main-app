create or replace function public.get_viewer_reward_payout_setup()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid(); v_age text; v_banks jsonb;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  select coalesce(verification_status,'not_verified') into v_age
    from private.viewer_reward_age_verifications where user_id=v_uid;
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'bank_name',bank_name,'account_last4',account_last4,'verification_status',verification_status) order by created_at desc),'[]'::jsonb)
    into v_banks from private.viewer_reward_bank_accounts where user_id=v_uid;
  return jsonb_build_object('age_status',coalesce(v_age,'not_verified'),'bank_accounts',v_banks);
end;
$$;

create or replace function public.declare_viewer_reward_age()
returns text language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  insert into private.viewer_reward_age_verifications(user_id,declared_over_18,verification_status,updated_at)
    values(v_uid,true,'pending',now())
    on conflict(user_id) do update set declared_over_18=true,verification_status=case when private.viewer_reward_age_verifications.verification_status='verified' then 'verified' else 'pending' end,updated_at=now();
  return 'pending';
end;
$$;

create or replace function public.viewer_rewards_release_hold(p_user_id uuid,p_amount numeric,p_reference text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_wallet private.viewer_reward_wallets%rowtype; v_key text;
begin
  if p_user_id is null or p_amount is null or p_amount<=0 or coalesce(length(p_reference),0)<4 then raise exception 'Invalid review input'; end if;
  select * into v_wallet from private.viewer_reward_wallets where user_id=p_user_id for update;
  if not found or v_wallet.on_hold_balance<p_amount then raise exception 'Insufficient held balance'; end if;
  v_key:='viewer-release:'||p_reference;
  if exists(select 1 from private.viewer_reward_ledger where idempotency_key=v_key) then return false; end if;
  update private.viewer_reward_wallets set on_hold_balance=on_hold_balance-p_amount,available_balance=available_balance+p_amount,updated_at=now() where user_id=p_user_id;
  insert into private.viewer_reward_ledger(user_id,entry_type,amount,idempotency_key,description)
    values(p_user_id,'earning_released',p_amount,v_key,'Viewer rewards released after verification');
  return true;
end;
$$;

create or replace function public.viewer_rewards_set_withdrawal_status(p_withdrawal_id uuid,p_status text,p_reference text default null,p_failure_reason text default null)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_row private.viewer_reward_withdrawals%rowtype;
begin
  if p_status not in ('processing','completed','failed') then raise exception 'Invalid withdrawal status'; end if;
  select * into v_row from private.viewer_reward_withdrawals where id=p_withdrawal_id for update;
  if not found then raise exception 'Withdrawal not found'; end if;
  if v_row.status in ('completed','failed') then return false; end if;
  update private.viewer_reward_withdrawals set status=p_status,payment_reference=coalesce(p_reference,payment_reference),failure_reason=p_failure_reason,completed_at=case when p_status in ('completed','failed') then now() else null end where id=p_withdrawal_id;
  if p_status='failed' then
    update private.viewer_reward_wallets set available_balance=available_balance+v_row.amount,updated_at=now() where user_id=v_row.user_id;
    insert into private.viewer_reward_ledger(user_id,entry_type,amount,withdrawal_id,idempotency_key,description)
      values(v_row.user_id,'withdrawal_refund',v_row.amount,v_row.id,'viewer-refund:'||v_row.id::text,'Failed bank transfer refunded to available balance') on conflict(idempotency_key) do nothing;
  elsif p_status='completed' then
    update private.viewer_reward_wallets set lifetime_withdrawn=lifetime_withdrawn+v_row.amount,updated_at=now() where user_id=v_row.user_id;
    insert into private.viewer_reward_ledger(user_id,entry_type,amount,withdrawal_id,idempotency_key,description)
      values(v_row.user_id,'withdrawal_paid',-v_row.amount,v_row.id,'viewer-paid:'||v_row.id::text,'Bank transfer completed') on conflict(idempotency_key) do nothing;
  end if;
  return true;
end;
$$;

revoke all on function public.get_viewer_reward_payout_setup() from public,anon;
revoke all on function public.declare_viewer_reward_age() from public,anon;
revoke all on function public.viewer_rewards_release_hold(uuid,numeric,text) from public,anon,authenticated;
revoke all on function public.viewer_rewards_set_withdrawal_status(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.get_viewer_reward_payout_setup() to authenticated;
grant execute on function public.declare_viewer_reward_age() to authenticated;
grant execute on function public.viewer_rewards_release_hold(uuid,numeric,text) to service_role;
grant execute on function public.viewer_rewards_set_withdrawal_status(uuid,text,text,text) to service_role;
