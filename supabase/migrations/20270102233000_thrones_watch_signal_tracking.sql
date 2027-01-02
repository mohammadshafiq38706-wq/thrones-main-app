create table if not exists private.video_watch_signals (
  id bigint generated always as identity primary key,
  session_id uuid not null unique,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  watched_seconds numeric(10,2) not null check (watched_seconds >= 0),
  duration_seconds numeric(10,2) not null check (duration_seconds > 0),
  completion_ratio numeric(6,5) not null check (completion_ratio >= 0 and completion_ratio <= 1.5),
  ended boolean not null default false,
  skipped boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists video_watch_signals_viewer_video_time_idx on private.video_watch_signals(viewer_id, video_id, created_at desc);
create index if not exists video_watch_signals_video_time_idx on private.video_watch_signals(video_id, created_at desc);
alter table private.video_watch_signals enable row level security;
revoke all on table private.video_watch_signals from public, anon, authenticated, service_role;
revoke all on schema private from public, anon, authenticated, service_role;
grant usage on schema private to postgres, service_role;

create or replace function public.record_video_watch_signal(
  p_session_id uuid, p_video_id uuid, p_watched_seconds numeric,
  p_duration_seconds numeric, p_ended boolean default false
) returns boolean language plpgsql security definer set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_watched numeric(10,2);
  v_duration numeric(10,2);
begin
  if v_uid is null or p_session_id is null or p_video_id is null
    or p_watched_seconds is null or p_duration_seconds is null
    or p_watched_seconds < 0 or p_duration_seconds <= 0
    or p_watched_seconds > p_duration_seconds * 1.5 then return false; end if;
  select user_id into v_owner from public.videos where id = p_video_id and status = 'published';
  if v_owner is null or v_owner = v_uid or not public.can_view_video(p_video_id) then return false; end if;
  v_duration := least(p_duration_seconds, 86400);
  v_watched := least(p_watched_seconds, v_duration * 1.5);
  insert into private.video_watch_signals(
    session_id, viewer_id, video_id, watched_seconds, duration_seconds,
    completion_ratio, ended, skipped
  ) values (
    p_session_id, v_uid, p_video_id, v_watched, v_duration,
    least(v_watched / v_duration, 1.5), coalesce(p_ended,false),
    (v_watched / v_duration) < 0.30
  )
  on conflict(session_id) do update set
    watched_seconds = greatest(private.video_watch_signals.watched_seconds, excluded.watched_seconds),
    duration_seconds = excluded.duration_seconds,
    completion_ratio = greatest(private.video_watch_signals.completion_ratio, excluded.completion_ratio),
    ended = private.video_watch_signals.ended or excluded.ended,
    skipped = excluded.skipped, updated_at = now()
  where private.video_watch_signals.viewer_id = v_uid
    and private.video_watch_signals.video_id = p_video_id;
  return true;
end;
$function$;
revoke all on function public.record_video_watch_signal(uuid,uuid,numeric,numeric,boolean) from public, anon, authenticated;
grant execute on function public.record_video_watch_signal(uuid,uuid,numeric,numeric,boolean) to authenticated;
