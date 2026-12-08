begin;

create table competition_private.city_bonus_claims (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  claimed_at timestamptz not null
);
alter table competition_private.city_bonus_claims enable row level security;

create function public.award_city_bonus(p_order text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  player uuid := competition_private.require_player();
  awarded boolean;
begin
  if (competition_private.clock() at time zone 'America/New_York')::date < date '2026-12-01'
     or p_order is distinct from array['candle','mitten','mug','bell','star']::text[] then
    raise exception using errcode = '22023', message = 'The city bonus answer is invalid or unavailable.';
  end if;
  insert into competition_private.city_bonus_claims(user_id,claimed_at)
    values (player,competition_private.clock()) on conflict (user_id) do nothing;
  awarded := found;
  if awarded then
    update public.scoreboard_updates set revision = revision + 1 where id = 1;
  end if;
  return jsonb_build_object('points',50,'duplicate',not awarded);
end;
$$;

revoke execute on function public.award_city_bonus(text[]) from public, anon, authenticated;
grant execute on function public.award_city_bonus(text[]) to authenticated;

create or replace function public.get_leaderboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  leaderboard jsonb;
  open_days integer;
  final_scores boolean;
  local_day date;
begin
  if not competition_private.is_calendar_admin() then
    perform competition_private.require_player();
  end if;
  local_day := (competition_private.clock() at time zone 'America/New_York')::date;
  final_scores := local_day >= date '2026-12-25';
  select coalesce(max(puzzle_day),0) into open_days from competition_private.rules
    where make_date(2026,12,puzzle_day) <= local_day;
  select jsonb_agg((jsonb_build_object('slug',roster.slug,'name',coalesce(p.display_name,roster.name),'days',
    coalesce((select jsonb_agg(jsonb_build_object('day',r.puzzle_day,'points',r.score,'hints',r.hints_used,'elapsedMs',r.elapsed_active_ms) order by r.puzzle_day)
      from public.puzzle_results r where r.user_id=p.id and r.puzzle_day<=open_days),'[]'::jsonb))
    || case when final_scores then jsonb_build_object('bonusPoints',case when b.user_id is null then 0 else 50 end)
       else '{}'::jsonb end) order by roster.name)
  into leaderboard
  from (values ('upasana','Upasana'),('ramyani','Ramyani'),('priya','Priya'),('savani','Savani'),('shreya','Shreya')) roster(slug,name)
    left join public.profiles p on p.player_slug=roster.slug
    left join competition_private.city_bonus_claims b on b.user_id=p.id;
  return jsonb_build_object('players',leaderboard,'openDays',open_days,'finalScores',final_scores);
end;
$$;

commit;
