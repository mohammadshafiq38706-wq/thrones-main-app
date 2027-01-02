create or replace function public.get_my_unified_wallet_dashboard()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_creator jsonb;
  v_viewer jsonb;
  v_gaming jsonb;
  v_referral jsonb;
  v_transactions jsonb;
  v_withdrawals jsonb;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;

  select jsonb_build_object('balance',coalesce(w.balance,0),'pending_balance',coalesce(w.pending_balance,0),
    'lifetime_earned',coalesce(w.lifetime_earned,0),'lifetime_paid',coalesce(w.lifetime_paid,0),'minimum_withdrawal',3000)
  into v_creator from (select 1) seed left join public.thrones_reward_wallets w
    on w.user_id=v_uid and w.wallet_type='creator_earnings';

  select jsonb_build_object('balance',coalesce(w.available_balance,0),'pending_balance',coalesce(w.on_hold_balance,0),
    'lifetime_earned',coalesce(w.lifetime_earned,0),'lifetime_paid',coalesce(w.lifetime_withdrawn,0),'minimum_withdrawal',20)
  into v_viewer from (select 1) seed left join private.viewer_reward_wallets w on w.user_id=v_uid;

  select jsonb_build_object('balance',coalesce(w.available_balance,0),'pending_balance',0,
    'lifetime_earned',coalesce(w.lifetime_credited,0),'lifetime_paid',coalesce(w.lifetime_withdrawn,0),'minimum_withdrawal',3000)
  into v_gaming from (select 1) seed left join public.arena_wallets w on w.user_id=v_uid;

  select jsonb_build_object('earned_total',coalesce(sum(amount),0),
    'pending_total',coalesce(sum(amount) filter(where lower(status) in ('pending','processing','under_review')),0))
  into v_referral from public.earning_transactions where user_id=v_uid and earning_type='referral';

  with activity as (
    select 'creator_earnings'::text wallet_type,entry_type,amount,description,created_at,verification_status::text status
      from public.thrones_reward_ledger where user_id=v_uid and wallet_type='creator_earnings'
    union all
    select 'viewer_rewards',entry_type,amount,description,created_at,status::text
      from private.viewer_reward_ledger where user_id=v_uid
    union all
    select 'gaming',entry_type,amount,description,created_at,null::text
      from public.arena_wallet_ledger where user_id=v_uid
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb)
    into v_transactions from (select * from activity order by created_at desc limit 40) x;

  with all_withdrawals as (
    select id,'creator_earnings'::text wallet_type,amount,status,requested_at,payout_reference::text payment_reference
      from public.thrones_reward_withdrawals where user_id=v_uid and wallet_type='creator_earnings'
    union all
    select id,'viewer_rewards',amount,status,requested_at,payment_reference::text
      from private.viewer_reward_withdrawals where user_id=v_uid
    union all
    select id,'gaming',amount,status,requested_at,payment_reference::text
      from public.arena_wallet_withdrawals where user_id=v_uid
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.requested_at desc),'[]'::jsonb)
    into v_withdrawals from (select * from all_withdrawals order by requested_at desc limit 30) x;

  return jsonb_build_object('currency','INR',
    'wallets',jsonb_build_object('creator_earnings',coalesce(v_creator,'{}'::jsonb),
      'viewer_rewards',coalesce(v_viewer,'{}'::jsonb),'gaming',coalesce(v_gaming,'{}'::jsonb)),
    'referrals',coalesce(v_referral,'{"earned_total":0,"pending_total":0}'::jsonb),
    'transactions',coalesce(v_transactions,'[]'::jsonb),'withdrawals',coalesce(v_withdrawals,'[]'::jsonb),
    'updated_at',now());
end;
$function$;

revoke all on function public.get_my_unified_wallet_dashboard() from public,anon;
grant execute on function public.get_my_unified_wallet_dashboard() to authenticated,service_role;
