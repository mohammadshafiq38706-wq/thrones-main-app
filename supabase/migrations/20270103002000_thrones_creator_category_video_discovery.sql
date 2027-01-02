-- Align the individual video taxonomy with the creator profile taxonomy.
-- A small relevance bonus is applied only when a video matches its creator's declared categories.
-- This is a ranking signal, not a visibility rule; all existing visibility checks remain intact.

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
  with viewer as (select auth.uid() as user_id),
  candidates as (
    select
      v.id, v.user_id, v.title, v.description, v.video_url, v.thumbnail_url,
      v.category, coalesce(v.views, 0)::bigint as views,
      coalesce(v.likes_count, 0)::bigint as likes_count, v.created_at,
      coalesce(v.is_short, false) as is_short,
      coalesce(nullif(p.display_name, ''), nullif(p.username, ''), 'Creator') as creator,
      p.avatar_url,
      coalesce(v.category = any(p.creator_categories), false) as creator_category_match,
      exists (select 1 from public.creator_follows f
        where f.follower_id = viewer.user_id and f.creator_id = v.user_id and f.status = 'accepted') as is_following,
      (select count(*) from public.video_likes l where l.video_id = v.id)::numeric as like_total,
      (select count(*) from public.video_comments c where c.video_id = v.id)::numeric as comment_total,
      (select count(*) from public.video_shares s where s.video_id = v.id)::numeric as share_total,
      exists (select 1 from public.video_likes l where l.video_id = v.id and l.user_id = viewer.user_id) as viewer_liked,
      exists (select 1 from public.saved_videos sv where sv.video_id = v.id and sv.user_id = viewer.user_id) as viewer_saved,
      exists (select 1 from public.search_history sh
        where sh.user_id = viewer.user_id and length(trim(sh.search_query)) >= 2
          and (coalesce(v.title, '') ilike '%' || trim(sh.search_query) || '%'
            or coalesce(v.description, '') ilike '%' || trim(sh.search_query) || '%'
            or coalesce(v.category, '') ilike '%' || trim(sh.search_query) || '%')
          and sh.created_at > now() - interval '30 days') as matches_recent_search
    from public.videos v
    join public.profiles p on p.id = v.user_id
    cross join viewer
    where viewer.user_id is not null and v.status = 'published'
      and v.user_id <> viewer.user_id and public.can_view_video(v.id)
      and (p_category is null or p_category = '' or lower(coalesce(v.category, '')) = lower(p_category))
      and (p_feed <> 'shorts' or coalesce(v.is_short, false) = true)
      and (p_feed <> 'following' or exists (
        select 1 from public.creator_follows f
        where f.follower_id = viewer.user_id and f.creator_id = v.user_id and f.status = 'accepted'))
  ),
  scored as (
    select c.*,
      (30.0 * exp(-greatest(extract(epoch from (now() - c.created_at)), 0) / 3600.0 / 120.0)
       + 4.0 * ln(1.0 + c.like_total * 3.0 + c.comment_total * 2.0 + c.share_total * 4.0 + c.views * 0.08)
       + case when c.is_following then 18.0 else 0.0 end
       + case when c.matches_recent_search then 12.0 else 0.0 end
       + case when c.viewer_liked then 2.0 else 0.0 end
       + case when c.viewer_saved then 5.0 else 0.0 end
       + case when c.creator_category_match then 4.0 else 0.0 end
       + (('x' || substr(md5(c.id::text || (select user_id::text from viewer)), 1, 8))::bit(32)::bigint::numeric / 4294967295.0) * 2.0
      ) as for_you_score,
      ((c.views + c.like_total * 8.0 + c.comment_total * 5.0 + c.share_total * 12.0)
       / power(greatest(extract(epoch from (now() - c.created_at)) / 3600.0, 1.0), 0.75)) as trending_score
    from candidates c
  )
  select s.id, s.user_id, s.title, s.description, s.video_url, s.thumbnail_url,
    s.category, s.views, s.likes_count, s.created_at, s.is_short, s.creator, s.avatar_url,
    case when p_feed = 'trending' then s.trending_score
      when p_feed = 'latest' then extract(epoch from s.created_at)::numeric
      else s.for_you_score end as recommendation_score
  from scored s
  order by
    case when p_feed = 'trending' then s.trending_score end desc nulls last,
    case when p_feed in ('for_you', 'following', 'shorts') then s.for_you_score end desc nulls last,
    case when p_feed = 'latest' then s.created_at end desc nulls last,
    s.created_at desc
  limit greatest(1, least(coalesce(p_limit, 30), 60))
  offset greatest(0, least(coalesce(p_offset, 0), 500));
$function$;

revoke all on function public.get_thrones_recommended_videos(text, text, integer, integer) from public, anon;
grant execute on function public.get_thrones_recommended_videos(text, text, integer, integer) to authenticated;
