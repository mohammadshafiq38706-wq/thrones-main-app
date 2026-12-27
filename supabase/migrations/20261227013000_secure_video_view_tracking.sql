-- Secure, deduplicated video view tracking for THRONES.
-- The event ledger is private; clients can only call the narrow RPC.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;

create table if not exists private.video_view_events (
  id bigint generated always as identity primary key,
  video_id uuid not null references public.videos(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_on date not null default (timezone('utc', now()))::date,
  watched_seconds numeric(10,2) not null,
  duration_seconds numeric(10,2) not null,
  is_short boolean not null default false,
  created_at timestamptz not null default now(),
  constraint video_view_events_daily_unique unique (video_id, viewer_id, viewed_on),
  constraint video_view_events_watch_positive check (watched_seconds > 0),
  constraint video_view_events_duration_positive check (duration_seconds > 0)
);

alter table private.video_view_events enable row level security;
revoke all on table private.video_view_events from public, anon, authenticated, service_role;
create index if not exists video_view_events_video_day_idx
  on private.video_view_events (video_id, viewed_on desc);

create or replace function public.thrones_guard_video_views_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.views is distinct from old.views
     and pg_catalog.current_setting('thrones.allow_view_count_update', true) is distinct from 'on' then
    raise exception 'Video view counts can only be changed by the trusted view recorder'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;

revoke all on function public.thrones_guard_video_views_update() from public, anon, authenticated;

drop trigger if exists thrones_guard_video_views_update on public.videos;
create trigger thrones_guard_video_views_update
before update of views on public.videos
for each row execute function public.thrones_guard_video_views_update();

create or replace function public.record_video_view(
  p_video_id uuid,
  p_watched_seconds numeric,
  p_duration_seconds numeric,
  p_current_time_seconds numeric
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_viewer_id uuid := auth.uid();
  v_owner_id uuid;
  v_is_short boolean;
  v_inserted integer;
begin
  if v_viewer_id is null
     or p_video_id is null
     or p_watched_seconds is null
     or p_duration_seconds is null
     or p_current_time_seconds is null
     or p_duration_seconds <= 0
     or p_watched_seconds <= 0
     or p_watched_seconds > p_duration_seconds * 1.5
     or p_current_time_seconds < 0
     or p_current_time_seconds > p_duration_seconds + 2 then
    return false;
  end if;

  select v.user_id, coalesce(v.is_short, false)
    into v_owner_id, v_is_short
  from public.videos v
  where v.id = p_video_id
    and v.status = 'published';

  if v_owner_id is null
     or v_owner_id = v_viewer_id
     or not public.can_view_video(p_video_id) then
    return false;
  end if;

  if v_is_short then
    if p_watched_seconds < p_duration_seconds * 0.90
       or p_current_time_seconds < p_duration_seconds * 0.90 then
      return false;
    end if;
  else
    if p_watched_seconds < 15 then
      return false;
    end if;
  end if;

  insert into private.video_view_events (
    video_id, viewer_id, viewed_on, watched_seconds, duration_seconds, is_short
  )
  values (
    p_video_id, v_viewer_id, (timezone('utc', now()))::date,
    p_watched_seconds, p_duration_seconds, v_is_short
  )
  on conflict (video_id, viewer_id, viewed_on) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return false;
  end if;

  perform pg_catalog.set_config('thrones.allow_view_count_update', 'on', true);

  update public.videos
  set views = coalesce(views, 0) + 1
  where id = p_video_id;

  return true;
end;
$function$;

revoke all on function public.record_video_view(uuid, numeric, numeric, numeric)
  from public, anon, authenticated;
grant execute on function public.record_video_view(uuid, numeric, numeric, numeric)
  to authenticated;
