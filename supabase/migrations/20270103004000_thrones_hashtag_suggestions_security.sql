-- Public hashtag trends are computed as the caller, so table RLS continues to enforce visibility.
-- Explicitly scope execution to public discovery clients and include all valid community tags.
create or replace function public.get_thrones_trending_hashtags(p_limit integer default 12)
returns table(hashtag text, usage_count bigint)
language sql
stable
set search_path = ''
as $function$
  with all_tags as (
    select unnest(v.hashtags) as hashtag
    from public.videos v
    where v.status = 'published'
      and v.created_at > now() - interval '30 days'
    union all
    select unnest(p.hashtags)
    from public.social_posts p
    where p.created_at > now() - interval '30 days'
    union all
    select unnest(s.hashtags)
    from public.stories s
    where s.expires_at > now()
  )
  select lower(t.hashtag), count(*)::bigint
  from all_tags t
  where t.hashtag is not null
    and t.hashtag ~ '^[a-z0-9_]{1,30}$'
  group by lower(t.hashtag)
  order by count(*) desc, lower(t.hashtag) asc
  limit greatest(1, least(coalesce(p_limit, 12), 30));
$function$;

revoke all on function public.get_thrones_trending_hashtags(integer) from public;
grant execute on function public.get_thrones_trending_hashtags(integer) to anon, authenticated;
