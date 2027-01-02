alter table public.thrones_reward_program_config drop constraint thrones_reward_program_config_minimum_withdrawal_check;
update public.thrones_reward_program_config
set minimum_withdrawal=case program_key when 'viewer_rewards' then 20 when 'creator_earnings' then 3000 else minimum_withdrawal end,
updated_at=now()
where program_key in ('viewer_rewards','creator_earnings');
alter table public.thrones_reward_program_config
add constraint thrones_reward_program_config_minimum_withdrawal_check
check (minimum_withdrawal >= case program_key when 'viewer_rewards' then 20 when 'creator_earnings' then 3000 else 0 end);

create or replace function public.get_viewer_rewards_dashboard()
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid:=auth.uid(); v_wallet private.viewer_reward_wallets%rowtype;
v_today numeric(18,6); v_yesterday numeric(18,6); v_month numeric(18,6); v_last_month numeric(18,6); v_views bigint; v_withdrawals jsonb;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 select * into v_wallet from private.viewer_reward_wallets where user_id=v_uid;
 select coalesce(sum(reward_amount),0) into v_today from private.viewer_reward_valid_views where user_id=v_uid and (viewed_at at time zone 'Asia/Kolkata')::date=(now() at time zone 'Asia/Kolkata')::date;
 select coalesce(sum(reward_amount),0) into v_yesterday from private.viewer_reward_valid_views where user_id=v_uid and (viewed_at at time zone 'Asia/Kolkata')::date=((now() at time zone 'Asia/Kolkata')::date-1);
 select coalesce(sum(reward_amount),0) into v_month from private.viewer_reward_valid_views where user_id=v_uid and date_trunc('month',viewed_at at time zone 'Asia/Kolkata')=date_trunc('month',now() at time zone 'Asia/Kolkata');
 select coalesce(sum(reward_amount),0) into v_last_month from private.viewer_reward_valid_views where user_id=v_uid and date_trunc('month',viewed_at at time zone 'Asia/Kolkata')=date_trunc('month',(now() at time zone 'Asia/Kolkata')-interval '1 month');
 select count(*) into v_views from private.viewer_reward_valid_views where user_id=v_uid;
 select coalesce(jsonb_agg(jsonb_build_object('id',w.id,'amount',w.amount,'status',w.status,'requested_at',w.requested_at) order by w.requested_at desc),'[]'::jsonb) into v_withdrawals from (select * from private.viewer_reward_withdrawals where user_id=v_uid order by requested_at desc limit 20) w;
 return jsonb_build_object('available_balance',coalesce(v_wallet.available_balance,0),'on_hold_balance',coalesce(v_wallet.on_hold_balance,0),'lifetime_earned',coalesce(v_wallet.lifetime_earned,0),'lifetime_withdrawn',coalesce(v_wallet.lifetime_withdrawn,0),'earned_today',v_today,'earned_yesterday',v_yesterday,'earned_this_month',v_month,'earned_last_month',v_last_month,'valid_views',v_views,'reels_watched',v_views,'withdrawals',v_withdrawals,'minimum_withdrawal',20,'reward_per_1000_views',10);
end;
$function$;

create or replace function public.submit_viewer_reward_withdrawal(p_amount numeric,p_bank_account_id uuid)
returns uuid language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid:=auth.uid(); v_id uuid;
begin
 if v_uid is null then raise exception 'Authentication required'; end if;
 if p_amount is null or p_amount<20 then raise exception 'Minimum withdrawal is ₹20'; end if;
 if p_amount<>round(p_amount,2) then raise exception 'Withdrawal amount must have at most two decimal places'; end if;
 if not exists(select 1 from private.viewer_reward_age_verifications a where a.user_id=v_uid and a.verification_status='verified' and a.declared_over_18) then raise exception '18+ age verification is required'; end if;
 if not exists(select 1 from private.viewer_reward_bank_accounts b where b.id=p_bank_account_id and b.user_id=v_uid and b.verification_status='verified') then raise exception 'A verified bank account is required'; end if;
 update private.viewer_reward_wallets set available_balance=available_balance-p_amount,updated_at=now() where user_id=v_uid and available_balance>=p_amount;
 if not found then raise exception 'Insufficient available balance'; end if;
 insert into private.viewer_reward_withdrawals(user_id,bank_account_id,amount) values(v_uid,p_bank_account_id,p_amount) returning id into v_id;
 insert into private.viewer_reward_ledger(user_id,entry_type,amount,withdrawal_id,idempotency_key,description) values(v_uid,'withdrawal_debit',-p_amount,v_id,'viewer-withdrawal:'||v_id::text,'Bank transfer withdrawal requested');
 return v_id;
end;
$function$;

revoke all on function public.get_viewer_rewards_dashboard() from public,anon;
grant execute on function public.get_viewer_rewards_dashboard() to authenticated,service_role;
revoke all on function public.submit_viewer_reward_withdrawal(numeric,uuid) from public,anon;
grant execute on function public.submit_viewer_reward_withdrawal(numeric,uuid) to authenticated,service_role;
