-- THRONES Smart Algorithm 2.0
-- Uses authenticated watch behaviour to personalize category/creator/video ranking.
-- Watch signals remain private; wallet, reward and view-count logic are untouched.

create index if not exists video_watch_signals_viewer_created_idx
  on private.video_watch_signals (viewer_id, created_at desc);

create or replace function public.get_thrones_recommended_videos(
  p_feed text default 'for_you',
  p_category text default null,
  p_limit integer default 30,
  p_offset integer default 0
)
returns table (
  id uuid, user_id uuid, title text, description text, video_url text,
  thumbnail_url text, category text, views bigint, likes_count bigint,
  created_at timestamptz, is_short boolean, creator text, avatar_url text,
  recommendation_score numeric
)
language sql stable security definer set search_path = ''
as $function$
  with viewer as (
    select auth.uid() as user_id
  ),
  viewer_video_signals as (
    select
      ws.video_id,
      count(*)::integer as watch_count,
      avg(least(ws.completion_ratio, 1.0))::numeric as avg_completion,
      bool_or(ws.skipped or ws.completion_ratio < 0.30) as was_skipped,
      max(ws.created_at) as last_watch_at
    from private.video_watch_signals ws
    cross join viewer
    where ws.viewer_id = viewer.user_id
      and ws.created_at > now() - interval '90 days'
    group by ws.video_id
  ),
  watch_category_affinity as (
    select
      lower(btrim(v.category)) as category_key,
      least(
        14.0,
        count(*)::numeric * 1.25
          + avg(least(ws.completion_ratio, 1.0)) * 7.0
          + (count(*) filter (where ws.ended))::numeric * 0.75
      ) as affinity_score
    from private.video_watch_signals ws
    join public.videos v on v.id = ws.video_id
    cross join viewer
    where ws.viewer_id = viewer.user_id
      and ws.created_at > now() - interval '90 days'
      and nullif(btrim(v.category), '') is not null
    group by lower(btrim(v.category))
  ),
  watch_creator_affinity as (
    select
      v.user_id as creator_id,
      least(
        16.0,
        count(*)::numeric * 1.5
          + avg(least(ws.completion_ratio, 1.0)) * 7.0
          + (count(*) filter (where ws.ended))::numeric
      ) as affinity_score
    from private.video_watch_signals ws
    join public.videos v on v.id = ws.video_id
    cross join viewer
    where ws.viewer_id = viewer.user_id
      and ws.created_at > now() - interval '90 days'
    group by v.user_id
  ),
  candidates as (
    select
      v.id, v.user_id, v.title, v.description, v.video_url, v.thumbnail_url,
      v.category, coalesce(v.views, 0)::bigint as views,
      coalesce(v.likes_count, 0)::bigint as likes_count, v.created_at,
      coalesce(v.is_short, false) as is_short,
      coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'Creator') as creator,
      p.avatar_url,
      exists (
        select 1 from public.creator_follows f
        where f.follower_id = viewer.user_id
          and f.creator_id = v.user_id and f.status = 'accepted'
      ) as is_following,
      (select count(*) from public.video_likes l where l.video_id = v.id)::numeric as like_total,
      (select count(*) from public.video_comments c where c.video_id = v.id)::numeric as comment_total,
      (select count(*) from public.video_shares s where s.video_id = v.id)::numeric as share_total,
      exists (
        select 1 from public.video_likes l
        where l.video_id = v.id and l.user_id = viewer.user_id
      ) as viewer_liked,
      exists (
        select 1 from public.saved_videos sv
        where sv.video_id = v.id and sv.user_id = viewer.user_id
      ) as viewer_saved,
      exists (
        select 1 from public.search_history sh
        where sh.user_id = viewer.user_id
          and length(trim(sh.search_query)) >= 2
          and (
            coalesce(v.title, '') ilike '%' || trim(sh.search_query) || '%'
            or coalesce(v.description, '') ilike '%' || trim(sh.search_query) || '%'
            or coalesce(v.category, '') ilike '%' || trim(sh.search_query) || '%'
          )
          and sh.created_at > now() - interval '30 days'
      ) as matches_recent_search,
      coalesce(vws.watch_count, 0) as viewer_watch_count,
      coalesce(vws.avg_completion, 0)::numeric as viewer_avg_completion,
      coalesce(vws.was_skipped, false) as viewer_skipped,
      vws.last_watch_at,
      coalesce(wca.affinity_score, 0)::numeric as category_affinity,
      coalesce(wcra.affinity_score, 0)::numeric as creator_affinity
    from public.videos v
    join public.profiles p on p.id = v.user_id
    cross join viewer
    left join viewer_video_signals vws on vws.video_id = v.id
    left join watch_category_affinity wca
      on wca.category_key = lower(btrim(coalesce(v.category, '')))
    left join watch_creator_affinity wcra on wcra.creator_id = v.user_id
    where viewer.user_id is not null
      and v.status = 'published'
      and v.user_id <> viewer.user_id
      and public.can_view_video(v.id)
      and (p_category is null or p_category = ''
        or lower(coalesce(v.category, '')) = lower(p_category))
      and (p_feed <> 'shorts' or coalesce(v.is_short, false) = true)
      and (p_feed <> 'following' or exists (
        select 1 from public.creator_follows f
        where f.follower_id = viewer.user_id
          and f.creator_id = v.user_id and f.status = 'accepted'
      ))
  ),
  scored as (
    select c.*,
      (
        30.0 * exp(-greatest(extract(epoch from (now() - c.created_at)), 0) / 3600.0 / 120.0)
        + 4.0 * ln(1.0 + c.like_total * 3.0 + c.comment_total * 2.0 + c.share_total * 4.0 + c.views * 0.08)
        + case when c.is_following then 18.0 else 0.0 end
        + case when c.matches_recent_search then 12.0 else 0.0 end
        + case when c.viewer_liked then 2.0 else 0.0 end
        + case when c.viewer_saved then 5.0 else 0.0 end
        + c.category_affinity
        + c.creator_affinity
        + case when c.viewer_avg_completion >= 0.70 then 4.0 else 0.0 end
        - case when c.viewer_skipped then 16.0 else 0.0 end
        - case when c.last_watch_at > now() - interval '14 days'
          then least(10.0, c.viewer_watch_count::numeric * 3.0) else 0.0 end
        + (('x' || substr(md5(c.id::text || (select user_id::text from viewer)), 1, 8))::bit(32)::bigint::numeric / 4294967295.0) * 2.0
      ) as for_you_score,
      ((c.views + c.like_total * 8.0 + c.comment_total * 5.0 + c.share_total * 12.0)
        / power(greatest(extract(epoch from (now() - c.created_at)) / 3600.0, 1.0), 0.75)
      ) as trending_score
    from candidates c
  ),
  diversified as (
    select s.*,
      row_number() over (
        partition by s.user_id order by s.for_you_score desc, s.created_at desc, s.id
      ) as creator_position
    from scored s
  )
  select d.id, d.user_id, d.title, d.description, d.video_url, d.thumbnail_url,
    d.category, d.views, d.likes_count, d.created_at, d.is_short, d.creator, d.avatar_url,
    case
      when p_feed = 'trending' then d.trending_score
      when p_feed = 'latest' then extract(epoch from d.created_at)::numeric
      else d.for_you_score - greatest(d.creator_position - 2, 0)::numeric * 3.5
    end as recommendation_score
  from diversified d
  order by
    case when p_feed = 'trending' then d.trending_score end desc nulls last,
    case when p_feed in ('for_you', 'following', 'shorts')
      then d.for_you_score - greatest(d.creator_position - 2, 0)::numeric * 3.5
    end desc nulls last,
    case when p_feed = 'latest' then d.created_at end desc nulls last,
    d.created_at desc, d.id
  limit greatest(1, least(coalesce(p_limit, 30), 60))
  offset greatest(0, least(coalesce(p_offset, 0), 500));
$function$;

revoke all on function public.get_thrones_recommended_videos(text, text, integer, integer) from public, anon;
grant execute on function public.get_thrones_recommended_videos(text, text, integer, integer) to authenticated;
