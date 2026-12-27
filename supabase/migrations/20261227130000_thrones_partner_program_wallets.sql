-- THRONES Partner Program foundation: separate viewer and creator wallets.
-- No rewards are credited by this migration. Credits must come only from a
-- future server-verified playback pipeline after anti-fraud validation.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;

create table if not exists public.thrones_partner_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','suspended')),
  display_name text not null,
  contact_email text,
  contact_phone text,
  terms_version text not null,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  review_note text,
  unique (user_id)
);

create table if not exists public.thrones_reward_wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wallet_type text not null check (wallet_type in ('viewer_rewards','creator_earnings')),
  balance numeric(18,6) not null default 0 check (balance >= 0),
  lifetime_earned numeric(18,6) not null default 0 check (lifetime_earned >= 0),
  lifetime_paid numeric(18,6) not null default 0 check (lifetime_paid >= 0),
  currency char(3) not null default 'INR' check (currency = 'INR'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, wallet_type)
);

create table if not exists public.thrones_reward_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wallet_type text not null check (wallet_type in ('viewer_rewards','creator_earnings')),
  entry_type text not null check (entry_type in ('reward_credit','withdrawal_debit','adjustment_credit','adjustment_debit','reversal')),
  amount numeric(18,6) not null check (amount > 0),
  source_video_id uuid references public.videos(id) on delete set null,
  source_view_event_id bigint,
  idempotency_key text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  unique (wallet_type, idempotency_key)
);

create table if not exists public.thrones_reward_withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wallet_type text not null check (wallet_type in ('viewer_rewards','creator_earnings')),
  amount numeric(18,2) not null check (amount >= 3000),
  status text not null default 'requested'
    check (status in ('requested','under_review','approved','rejected','processing','paid','failed','cancelled')),
  payout_reference text,
  admin_note text,
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  paid_at timestamptz
);

create table if not exists public.thrones_reward_program_config (
  program_key text primary key,
  reward_per_1000_valid_views numeric(12,6) not null check (reward_per_1000_valid_views >= 0),
  eligible_content text not null check (eligible_content in ('shorts','all_videos')),
  minimum_withdrawal numeric(12,2) not null default 3000 check (minimum_withdrawal >= 3000),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.thrones_reward_program_config
  (program_key, reward_per_1000_valid_views, eligible_content, minimum_withdrawal)
values
  ('viewer_rewards', 10, 'shorts', 3000),
  ('creator_earnings', 3, 'all_videos', 3000)
on conflict (program_key) do update set
  reward_per_1000_valid_views = excluded.reward_per_1000_valid_views,
  eligible_content = excluded.eligible_content,
  minimum_withdrawal = excluded.minimum_withdrawal,
  updated_at = now();

create index if not exists thrones_partner_applications_user_status_idx
  on public.thrones_partner_applications (user_id, status);
create index if not exists thrones_reward_ledger_user_created_idx
  on public.thrones_reward_ledger (user_id, created_at desc);
create index if not exists thrones_reward_withdrawals_user_created_idx
  on public.thrones_reward_withdrawals (user_id, requested_at desc);

alter table public.thrones_partner_applications enable row level security;
alter table public.thrones_reward_wallets enable row level security;
alter table public.thrones_reward_ledger enable row level security;
alter table public.thrones_reward_withdrawals enable row level security;
alter table public.thrones_reward_program_config enable row level security;

drop policy if exists thrones_partner_applications_deny_client on public.thrones_partner_applications;
create policy thrones_partner_applications_deny_client on public.thrones_partner_applications
  for all to anon, authenticated using (false) with check (false);
drop policy if exists thrones_reward_wallets_deny_client on public.thrones_reward_wallets;
create policy thrones_reward_wallets_deny_client on public.thrones_reward_wallets
  for all to anon, authenticated using (false) with check (false);
drop policy if exists thrones_reward_ledger_deny_client on public.thrones_reward_ledger;
create policy thrones_reward_ledger_deny_client on public.thrones_reward_ledger
  for all to anon, authenticated using (false) with check (false);
drop policy if exists thrones_reward_withdrawals_deny_client on public.thrones_reward_withdrawals;
create policy thrones_reward_withdrawals_deny_client on public.thrones_reward_withdrawals
  for all to anon, authenticated using (false) with check (false);
drop policy if exists thrones_reward_program_config_deny_client on public.thrones_reward_program_config;
create policy thrones_reward_program_config_deny_client on public.thrones_reward_program_config
  for all to anon, authenticated using (false) with check (false);

revoke all on public.thrones_partner_applications, public.thrones_reward_wallets,
  public.thrones_reward_ledger, public.thrones_reward_withdrawals,
  public.thrones_reward_program_config from public, anon, authenticated;
grant all on public.thrones_partner_applications, public.thrones_reward_wallets,
  public.thrones_reward_ledger, public.thrones_reward_withdrawals,
  public.thrones_reward_program_config to service_role;
