create or replace function public.submit_thrones_partner_application(p_terms_version text default '2026-12-v1')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_user uuid := auth.uid(); v_name text; v_email text;
begin
  if v_user is null then raise exception 'Please sign in first'; end if;
  if p_terms_version is null or length(p_terms_version) > 40 then raise exception 'Invalid terms version'; end if;
  select coalesce(nullif(p.display_name,''), nullif(p.username,''), 'THRONES Creator')
    into v_name from public.profiles p where p.id=v_user;
  select u.email into v_email from auth.users u where u.id=v_user;
  insert into public.thrones_partner_applications(user_id,display_name,contact_email,terms_version)
  values(v_user,coalesce(v_name,'THRONES Creator'),v_email,p_terms_version)
  on conflict(user_id) do update set
    status=case when public.thrones_partner_applications.status='rejected' then 'pending' else public.thrones_partner_applications.status end,
    submitted_at=case when public.thrones_partner_applications.status='rejected' then now() else public.thrones_partner_applications.submitted_at end,
    terms_version=excluded.terms_version
  returning id into v_user;
  return v_user;
end;
$$;
revoke all on function public.submit_thrones_partner_application(text) from public,anon;
grant execute on function public.submit_thrones_partner_application(text) to authenticated;

create or replace function public.get_thrones_reward_wallets()
returns table(wallet_type text,balance numeric,lifetime_earned numeric,lifetime_paid numeric)
language sql
security definer
set search_path = ''
as $$
  select w.wallet_type,w.balance,w.lifetime_earned,w.lifetime_paid
  from public.thrones_reward_wallets w
  where w.user_id=auth.uid()
  order by w.wallet_type;
$$;
revoke all on function public.get_thrones_reward_wallets() from public,anon;
grant execute on function public.get_thrones_reward_wallets() to authenticated;
