alter table public.videos add column if not exists hashtags text[] not null default '{}';
alter table public.social_posts add column if not exists hashtags text[] not null default '{}';
alter table public.stories add column if not exists hashtags text[] not null default '{}';

alter table public.videos drop constraint if exists videos_hashtags_valid;
alter table public.videos add constraint videos_hashtags_valid check (
  cardinality(hashtags) <= 8 and (cardinality(hashtags) = 0 or array_to_string(hashtags, ',') ~ '^[a-z0-9_]{1,30}(,[a-z0-9_]{1,30})*$')
);
alter table public.social_posts drop constraint if exists social_posts_hashtags_valid;
alter table public.social_posts add constraint social_posts_hashtags_valid check (
  cardinality(hashtags) <= 8 and (cardinality(hashtags) = 0 or array_to_string(hashtags, ',') ~ '^[a-z0-9_]{1,30}(,[a-z0-9_]{1,30})*$')
);
alter table public.stories drop constraint if exists stories_hashtags_valid;
alter table public.stories add constraint stories_hashtags_valid check (
  cardinality(hashtags) <= 8 and (cardinality(hashtags) = 0 or array_to_string(hashtags, ',') ~ '^[a-z0-9_]{1,30}(,[a-z0-9_]{1,30})*$')
);

create index if not exists videos_hashtags_gin_idx on public.videos using gin (hashtags);
create index if not exists social_posts_hashtags_gin_idx on public.social_posts using gin (hashtags);
create index if not exists stories_hashtags_gin_idx on public.stories using gin (hashtags);

update public.videos v set hashtags = coalesce((
  select array_agg(distinct lower(m[1]) order by lower(m[1]))
  from regexp_matches(coalesce(v.title,'') || ' ' || coalesce(v.description,''), '#([[:alnum:]_]{1,30})', 'g') as m
), '{}') where cardinality(v.hashtags) = 0;

update public.social_posts p set hashtags = coalesce((
  select array_agg(distinct lower(m[1]) order by lower(m[1]))
  from regexp_matches(coalesce(p.caption,''), '#([[:alnum:]_]{1,30})', 'g') as m
), '{}') where cardinality(p.hashtags) = 0;

update public.stories s set hashtags = coalesce((
  select array_agg(distinct lower(m[1]) order by lower(m[1]))
  from regexp_matches(coalesce(s.caption,''), '#([[:alnum:]_]{1,30})', 'g') as m
), '{}') where cardinality(s.hashtags) = 0;