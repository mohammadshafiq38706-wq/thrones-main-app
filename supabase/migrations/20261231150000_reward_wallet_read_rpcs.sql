-- Secure, owner-scoped reads for the Partner Program wallet page.
-- The underlying bank account and withdrawal tables remain private to clients.
create or replace function public.get_thrones_reward_payout_accounts()
returns table(
  id uuid,
  account_holder_name text,
  bank_name text,
  account_last4 text,
  ifsc_masked text,
  verification_status text,
  verified_at timestamptz
)
language plpgsql
security definer
set search_path=''
as $function$
declare v_user uuid:=auth.uid();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  return query
  select b.id,b.account_holder_name,b.bank_name,b.account_last4,b.ifsc_masked,b.verification_status,b.verified_at
  from private.viewer_reward_bank_accounts b
  where b.user_id=v_user
  order by (b.verification_status='verified') desc,b.created_at desc;
end;
$function$;

create or replace function public.get_thrones_reward_withdrawal_history(p_limit integer default 20)
returns table(
  id uuid,
  wallet_type text,
  amount numeric,
  status text,
  requested_at timestamptz,
  reviewed_at timestamptz,
  paid_at timestamptz,
  payout_reference text,
  admin_note text
)
language plpgsql
security definer
set search_path=''
as $function$
declare v_user uuid:=auth.uid();
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  return query
  select w.id,w.wallet_type,w.amount,w.status,w.requested_at,w.reviewed_at,w.paid_at,w.payout_reference,w.admin_note
  from public.thrones_reward_withdrawals w
  where w.user_id=v_user
  order by w.requested_at desc
  limit greatest(1,least(coalesce(p_limit,20),50));
end;
$function$;

revoke all on function public.get_thrones_reward_payout_accounts() from public,anon;
grant execute on function public.get_thrones_reward_payout_accounts() to authenticated;
revoke all on function public.get_thrones_reward_withdrawal_history(integer) from public,anon;
grant execute on function public.get_thrones_reward_withdrawal_history(integer) to authenticated;
