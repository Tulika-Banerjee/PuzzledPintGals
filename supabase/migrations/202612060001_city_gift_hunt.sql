begin;

alter table competition_private.city_bonus_claims
  add column points integer not null default 50 check (points in (50,100));

create table competition_private.city_gift_hunt (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  solved integer not null default 0 check (solved between 0 and 3)
);
alter table competition_private.city_gift_hunt enable row level security;

-- Credit past claims as the first stop and preserve their original points.
insert into competition_private.city_gift_hunt(user_id,solved)
  select user_id,1 from competition_private.city_bonus_claims;

revoke execute on function public.award_city_bonus(text[]) from public, anon, authenticated;

create function public.get_city_gift_hunt() returns integer
language plpgsql stable security definer set search_path = '' as $$
declare
  player uuid := competition_private.require_player();
begin
  if competition_private.is_calendar_admin() then
    raise exception using errcode = '42501', message = 'Testing does not save hunt progress.';
  end if;
  return coalesce((select solved from competition_private.city_gift_hunt where user_id=player),0);
end;
$$;

create function public.solve_city_gift(p_stop integer,p_answer text[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  player uuid := competition_private.require_player();
  current_stop integer;
  solution text[];
begin
  if competition_private.is_calendar_admin() then
    raise exception using errcode = '42501', message = 'Testing does not save hunt progress.';
  end if;
  solution := case p_stop
    when 1 then array['candle','mitten','mug','bell','star']
    when 2 then array['0:0','1:0','2:0','3:0','4:0','5:0']
    when 3 then array['aquarium','tech','bridge','cheers']
  end;
  if (competition_private.clock() at time zone 'America/New_York')::date < date '2026-12-01'
     or solution is null or p_answer is distinct from solution then
    raise exception using errcode = '22023', message = 'The gift answer is invalid or unavailable.';
  end if;

  insert into competition_private.city_gift_hunt(user_id) values (player)
    on conflict (user_id) do nothing;
  select solved into current_stop from competition_private.city_gift_hunt where user_id=player for update;
  if p_stop <= current_stop then return current_stop; end if;
  if p_stop <> current_stop+1 then
    raise exception using errcode = '22023', message = 'Solve the earlier gifts first.';
  end if;
  update competition_private.city_gift_hunt set solved=p_stop where user_id=player;
  if p_stop=3 then
    insert into competition_private.city_bonus_claims(user_id,claimed_at,points)
      values (player,competition_private.clock(),100)
      on conflict (user_id) do update set points=excluded.points;
    update public.scoreboard_updates set revision=revision+1 where id=1;
  end if;
  return p_stop;
end;
$$;

revoke execute on function public.get_city_gift_hunt(), public.solve_city_gift(integer,text[]) from public, anon, authenticated;
grant execute on function public.get_city_gift_hunt(), public.solve_city_gift(integer,text[]) to authenticated;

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
  final_scores := local_day >= date '2026-12-24';
  select coalesce(max(puzzle_day),0) into open_days from competition_private.rules
    where make_date(2026,12,puzzle_day) <= local_day;
  select jsonb_agg((jsonb_build_object('slug',roster.slug,'name',coalesce(p.display_name,roster.name),'days',
    coalesce((select jsonb_agg(jsonb_build_object('day',r.puzzle_day,'points',r.score,'hints',r.hints_used,'elapsedMs',r.elapsed_active_ms) order by r.puzzle_day)
      from public.puzzle_results r where r.user_id=p.id and r.puzzle_day<=open_days),'[]'::jsonb))
    || case when final_scores then jsonb_build_object('bonusPoints',coalesce(b.points,0))
       else '{}'::jsonb end) order by roster.name)
  into leaderboard
  from (values ('upasana','Upasana'),('ramyani','Ramyani'),('priya','Priya'),('savani','Savani'),('shreya','Shreya')) roster(slug,name)
    left join public.profiles p on p.player_slug=roster.slug
    left join competition_private.city_bonus_claims b on b.user_id=p.id;
  return jsonb_build_object('players',leaderboard,'openDays',open_days,'finalScores',final_scores);
end;
$$;

commit;
