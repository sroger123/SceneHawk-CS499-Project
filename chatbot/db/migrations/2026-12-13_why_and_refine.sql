-- 2026-12-13: "Why this movie" quotes and the refine buttons.
--
-- Adds two small read-only functions. match_films() is NOT changed, so
-- rankings and scores stay exactly as they are.
--
--   film_evidence(ids, feelings)  up to 2 review quotes per film, one for each
--                                 of its top feelings (the requested ones if
--                                 any, else its strongest), each from the
--                                 review the model was surest about. Two
--                                 feelings that point at the same review give
--                                 one quote, not the same quote twice.
--   film_profile(id)              a film's top 3 feelings and its genres, used
--                                 by the "More like this" button.
--
-- Run once in the Supabase SQL editor, after genre_all.sql. Safe to re-run.
-- To undo: drop function film_evidence(integer[], text[], integer);
--          drop function film_profile(integer);
-- The website still works before this is run: it falls back to the one quote
-- match_films() already returns.

create or replace function film_evidence(
    p_tmdb_ids  integer[],
    p_feelings  text[]  default '{}',
    p_per_film  integer default 2
)
returns table (
    tmdb_id  integer,
    feeling  text,
    score    real,
    quote    text
)
language sql stable security definer
set search_path = public
as $$
    with picked as (
        select ff.tmdb_id, ff.feeling, ff.score, ff.evidence_review_id,
               row_number() over (
                   partition by ff.tmdb_id, ff.evidence_review_id
                   order by ff.score desc
               ) as dup               -- 1 = first feeling using this review
          from film_feelings ff
         where ff.tmdb_id = any (p_tmdb_ids)
           and ff.evidence_review_id is not null
           and (cardinality(coalesce(p_feelings, '{}')) = 0
                or ff.feeling = any (p_feelings))
    ),
    ranked as (
        select p.*,
               row_number() over (partition by p.tmdb_id order by p.score desc) as rk
          from picked p
         where p.dup = 1
    )
    select r.tmdb_id, r.feeling, round(r.score::numeric, 3)::real,
           evidence_snippet(rv.text, r.feeling)
      from ranked r
      join reviews rv on rv.review_id = r.evidence_review_id
     where r.rk <= least(greatest(coalesce(p_per_film, 2), 1), 3)
     order by r.tmdb_id, r.score desc;
$$;

create or replace function film_profile(p_tmdb_id integer)
returns table (
    title    text,
    genres   text[],
    feelings text[]
)
language sql stable security definer
set search_path = public
as $$
    select f.title, f.genres,
           coalesce((select array_agg(x.feeling order by x.score desc)
                       from (select ff.feeling, ff.score from film_feelings ff
                              where ff.tmdb_id = f.tmdb_id
                              order by ff.score desc limit 3) x), '{}')
      from films f
     where f.tmdb_id = p_tmdb_id;
$$;

revoke all on function film_evidence(integer[], text[], integer) from public;
revoke all on function film_profile(integer) from public;
grant execute on function film_evidence(integer[], text[], integer) to anon, authenticated;
grant execute on function film_profile(integer) to anon, authenticated;
