-- Isolated Viewer Rewards module. Does not alter THRONES Partner Program wallets.
create schema if not exists private;

create table if not exists private.viewer_reward_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  available_balance numeric(18,6) not null default 0 check (available_balance >= 0),
  on_hold_balance numeric(18,6) not null default 0 check (on_hold_balance >= 0),
  lifetime_earned numeric(18,6) not null default 0 check (lifetime_earned >= 0),
  lifetime_withdrawn numeric(18,6) not null default 0 check (lifetime_withdrawn >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists private.viewer_reward_valid_views (
  id bigint generated always as identity primary key,
  source_event_id bigint not null unique references private.video_view_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reel_id uuid not null references public.videos(id) on delete cascade,
  watch_duration numeric(10,2) not null,
  viewed_at timestamptz not null default now(),
  valid_flag boolean not null default true,
  reward_amount numeric(18,6) not null default 0.010000
);
create unique index if not exists viewer_reward_valid_views_daily_unique
  on private.viewer_reward_valid_views(user_id, reel_id, ((viewed_at at time zone 'Asia/Kolkata')::date));
create index if not exists viewer_reward_views_user_time_idx on private.viewer_reward_valid_views(user_id, viewed_at desc);

create table if not exists private.viewer_reward_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check (entry_type in ('earning_hold','earning_released','withdrawal_debit','withdrawal_refund','withdrawal_paid','adjustment')),
  amount numeric(18,6) not null,
  status text not null default 'posted',
  source_view_id bigint references private.viewer_reward_valid_views(id),
  withdrawal_id uuid,
  idempotency_key text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists viewer_reward_ledger_user_time_idx on private.viewer_reward_ledger(user_id, created_at desc);

create table if not exists private.viewer_reward_bank_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_account_token text not null,
  account_holder_name text not null,
  bank_name text,
  account_last4 text not null,
  ifsc_masked text,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','failed')),
  created_at timestamptz not null default now(),
  verified_at timestamptz
);
create index if not exists viewer_reward_bank_user_idx on private.viewer_reward_bank_accounts(user_id);

create table if not exists private.viewer_reward_age_verifications (
  user_id uuid primary key references auth.users(id) on delete cascade,
  declared_over_18 boolean not null default false,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  provider_reference text,
  verified_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists private.viewer_reward_withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bank_account_id uuid not null references private.viewer_reward_bank_accounts(id),
  amount numeric(18,6) not null check (amount >= 20),
  status text not null default 'pending' check (status in ('pending','processing','completed','failed')),
  payment_reference text,
  failure_reason text,
  requested_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists viewer_reward_withdrawals_user_time_idx on private.viewer_reward_withdrawals(user_id, requested_at desc);

create table if not exists private.viewer_reward_fraud_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  event_type text not null,
  risk_score integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  reviewed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists private.viewer_reward_onboarding (
  user_id uuid primary key references auth.users(id) on delete cascade,
  completed_at timestamptz,
  version text not null default 'viewer-rewards-v1'
);

alter table private.viewer_reward_wallets enable row level security;
alter table private.viewer_reward_valid_views enable row level security;
alter table private.viewer_reward_ledger enable row level security;
alter table private.viewer_reward_bank_accounts enable row level security;
alter table private.viewer_reward_age_verifications enable row level security;
alter table private.viewer_reward_withdrawals enable row level security;
alter table private.viewer_reward_fraud_events enable row level security;
alter table private.viewer_reward_onboarding enable row level security;

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to postgres, service_role;

create or replace function private.credit_viewer_reward_from_valid_view()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_reward numeric(18,6) := 0.010000;
  v_view_id bigint;
begin
  if new.is_short is not true then return new; end if;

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
    on_hold_balance = private.viewer_reward_wallets.on_hold_balance + excluded.on_hold_balance,
    lifetime_earned = private.viewer_reward_wallets.lifetime_earned + excluded.lifetime_earned,
    updated_at = now();

  insert into private.viewer_reward_ledger
    (user_id,entry_type,amount,source_view_id,idempotency_key,description)
  values
    (new.viewer_id,'earning_hold',v_reward,v_view_id,'viewer-view:'||new.id::text,'Valid Reel view reward held for verification')
  on conflict(idempotency_key) do nothing;

  return new;
end;
$$;

drop trigger if exists viewer_reward_credit_after_valid_view on private.video_view_events;
create trigger viewer_reward_credit_after_valid_view
after insert on private.video_view_events
for each row execute function private.credit_viewer_reward_from_valid_view();

create or replace function public.get_viewer_rewards_dashboard()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_wallet private.viewer_reward_wallets%rowtype;
  v_today numeric(18,6);
  v_yesterday numeric(18,6);
  v_month numeric(18,6);
  v_last_month numeric(18,6);
  v_views bigint;
  v_withdrawals jsonb;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  select * into v_wallet from private.viewer_reward_wallets where user_id=v_uid;
  select coalesce(sum(reward_amount),0) into v_today from private.viewer_reward_valid_views
    where user_id=v_uid and (viewed_at at time zone 'Asia/Kolkata')::date=(now() at time zone 'Asia/Kolkata')::date;
  select coalesce(sum(reward_amount),0) into v_yesterday from private.viewer_reward_valid_views
    where user_id=v_uid and (viewed_at at time zone 'Asia/Kolkata')::date=((now() at time zone 'Asia/Kolkata')::date-1);
  select coalesce(sum(reward_amount),0) into v_month from private.viewer_reward_valid_views
    where user_id=v_uid and date_trunc('month',viewed_at at time zone 'Asia/Kolkata')=date_trunc('month',now() at time zone 'Asia/Kolkata');
  select coalesce(sum(reward_amount),0) into v_last_month from private.viewer_reward_valid_views
    where user_id=v_uid and date_trunc('month',viewed_at at time zone 'Asia/Kolkata')=date_trunc('month',(now() at time zone 'Asia/Kolkata')-interval '1 month');
  select count(*) into v_views from private.viewer_reward_valid_views where user_id=v_uid;
  select coalesce(jsonb_agg(jsonb_build_object('id',w.id,'amount',w.amount,'status',w.status,'requested_at',w.requested_at) order by w.requested_at desc),'[]'::jsonb)
    into v_withdrawals from (select * from private.viewer_reward_withdrawals where user_id=v_uid order by requested_at desc limit 20) w;
  return jsonb_build_object(
    'available_balance',coalesce(v_wallet.available_balance,0),
    'on_hold_balance',coalesce(v_wallet.on_hold_balance,0),
    'lifetime_earned',coalesce(v_wallet.lifetime_earned,0),
    'lifetime_withdrawn',coalesce(v_wallet.lifetime_withdrawn,0),
    'earned_today',v_today,'earned_yesterday',v_yesterday,'earned_this_month',v_month,'earned_last_month',v_last_month,
    'valid_views',v_views,'reels_watched',v_views,'withdrawals',v_withdrawals,
    'minimum_withdrawal',20,'reward_per_1000_views',10
  );
end;
$$;

create or replace function public.submit_viewer_reward_withdrawal(p_amount numeric,p_bank_account_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  if p_amount is null or p_amount < 20 then raise exception 'Minimum withdrawal is ₹20'; end if;
  if not exists(select 1 from private.viewer_reward_age_verifications a where a.user_id=v_uid and a.verification_status='verified' and a.declared_over_18) then
    raise exception '18+ age verification is required';
  end if;
  if not exists(select 1 from private.viewer_reward_bank_accounts b where b.id=p_bank_account_id and b.user_id=v_uid and b.verification_status='verified') then
    raise exception 'A verified bank account is required';
  end if;
  update private.viewer_reward_wallets
    set available_balance=available_balance-p_amount, updated_at=now()
    where user_id=v_uid and available_balance>=p_amount;
  if not found then raise exception 'Insufficient available balance'; end if;
  insert into private.viewer_reward_withdrawals(user_id,bank_account_id,amount)
    values(v_uid,p_bank_account_id,p_amount) returning id into v_id;
  insert into private.viewer_reward_ledger(user_id,entry_type,amount,withdrawal_id,idempotency_key,description)
    values(v_uid,'withdrawal_debit',-p_amount,v_id,'viewer-withdrawal:'||v_id::text,'Bank transfer withdrawal requested');
  return v_id;
end;
$$;

create or replace function public.complete_viewer_rewards_onboarding()
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Authentication required'; end if;
  insert into private.viewer_reward_onboarding(user_id,completed_at)
    values(v_uid,now()) on conflict(user_id) do update set completed_at=excluded.completed_at;
  return true;
end;
$$;

revoke all on function public.get_viewer_rewards_dashboard() from public, anon;
revoke all on function public.submit_viewer_reward_withdrawal(numeric,uuid) from public, anon;
revoke all on function public.complete_viewer_rewards_onboarding() from public, anon;
grant execute on function public.get_viewer_rewards_dashboard() to authenticated;
grant execute on function public.submit_viewer_reward_withdrawal(numeric,uuid) to authenticated;
grant execute on function public.complete_viewer_rewards_onboarding() to authenticated;
revoke all on function private.credit_viewer_reward_from_valid_view() from public, anon, authenticated;

comment on schema private is 'Private THRONES data including isolated Viewer Rewards accounting.';
