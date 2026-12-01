-- Version 1 scoring for the 2026 Advent Calendar.
begin;
create schema if not exists competition_private;
revoke all on schema competition_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  player_slug text not null unique check (player_slug in ('upasana','ramyani','priya','savani','shreya')),
  created_at timestamptz not null default now()
);
create table competition_private.rules (
  puzzle_day integer primary key check (puzzle_day between 1 and 24),
  puzzle_type text not null unique,
  target_ms integer not null check (target_ms > 0),
  count_mistakes boolean not null,
  efficiency_step integer not null,
  efficiency_bands integer[]
);
insert into competition_private.rules values
  (1, 'wordle', 180000, false, 3, null),
  (2, 'connections', 240000, true, 0, null),
  (3, 'crossword', 300000, true, 0, null),
  (4, 'semantle', 480000, false, 4, array[8,18,30,50]),
  (5, 'scramble', 120000, true, 0, null),
  (6, 'hints', 180000, true, 0, null),
  (7, 'spotle', 300000, false, 4, array[3,6,10,16]),
  (8, 'cryptic', 720000, true, 0, null),
  (9, 'strands', 360000, true, 0, null),
  (10, 'queens', 360000, true, 0, null),
  (11, 'nonogram', 420000, true, 0, null),
  (12, 'rebus', 180000, true, 0, null),
  (13, 'wordladder', 300000, false, 0, null),
  (14, 'worldle', 240000, false, 3, array[2,5,9,15]),
  (15, 'mastermind', 300000, false, 4, array[3,5,8,12]),
  (16, 'sudoku', 360000, true, 0, null),
  (17, 'cryptogram', 360000, true, 0, null),
  (18, 'globle', 300000, false, 3, array[2,5,9,15]),
  (19, 'songguess', 300000, false, 3, null),
  (20, 'spellingbee', 480000, false, 0, null),
  (21, 'waffle', 420000, false, 3, array[10,13,17,22]),
  (22, 'pinpoint', 240000, true, 0, null),
  (23, 'mysterysearch', 360000, true, 0, null),
  (24, 'airdraw', 480000, false, 0, null);

create table competition_private.puzzle_sessions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  puzzle_day integer not null references competition_private.rules(puzzle_day),
  started_at timestamptz not null,
  primary key (user_id, puzzle_day)
);
create table public.puzzle_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  puzzle_day integer not null references competition_private.rules(puzzle_day),
  status text not null default 'completed' check (status = 'completed'),
  puzzle_type text not null,
  score integer generated always as (accuracy_score + speed_score) stored,
  accuracy_score integer not null check (accuracy_score between 0 and 70),
  speed_score integer not null check (speed_score between 0 and 30),
  hints_used integer not null check (hints_used between 0 and 32),
  mistakes integer not null check (mistakes between 0 and attempts),
  attempts integer not null check (attempts between 1 and 2000),
  elapsed_active_ms integer not null check (elapsed_active_ms between 0 and 604800000),
  scoring_version integer not null check (scoring_version = 1),
  speed_eligible boolean not null,
  completed_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (user_id, puzzle_day)
);
create index puzzle_results_by_day on public.puzzle_results (puzzle_day);
create table public.scoreboard_updates (
  id integer primary key check (id = 1),
  revision bigint not null default 0
);
insert into public.scoreboard_updates(id) values (1);

alter table public.profiles enable row level security;
alter table public.puzzle_results enable row level security;
alter table public.scoreboard_updates enable row level security;
alter table competition_private.rules enable row level security;
alter table competition_private.puzzle_sessions enable row level security;
revoke all on public.profiles, public.puzzle_results, public.scoreboard_updates from public, anon, authenticated;
grant select on public.profiles, public.puzzle_results, public.scoreboard_updates to authenticated;
create policy profile_self on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy result_self on public.puzzle_results for select to authenticated using (user_id = (select auth.uid()));
create policy update_for_players on public.scoreboard_updates for select to authenticated
  using (exists (select 1 from public.profiles where id = (select auth.uid())));

create function competition_private.clock() returns timestamptz
language sql stable set search_path = '' as $$ select statement_timestamp() $$;

create function competition_private.require_player() returns uuid
language plpgsql stable set search_path = '' as $$
declare
  player uuid := auth.uid();
begin
  if player is null or not exists (select 1 from public.profiles p where p.id = player) then
    raise exception using errcode = '42501', message = 'A mapped player account is required.';
  end if;
  return player;
end;
$$;

create function competition_private.require_open_day(p_day integer) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_day is null or p_day not between 1 and 24 then
    raise exception using errcode = '22023', message = 'Invalid puzzle date.';
  end if;
  if (competition_private.clock() at time zone 'America/New_York')::date < make_date(2026, 12, p_day) then
    raise exception using errcode = '22023', message = 'This puzzle is not open for official scoring yet.';
  end if;
end;
$$;

create function public.begin_puzzle(p_day integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  player uuid := competition_private.require_player();
begin
  perform competition_private.require_open_day(p_day);
  insert into competition_private.puzzle_sessions values (player, p_day, competition_private.clock())
    on conflict do nothing;
end;
$$;

create function public.submit_puzzle_result(
  p_user_id uuid, p_day integer, p_version integer, p_hints integer, p_mistakes integer,
  p_attempts integer, p_elapsed_ms integer, p_offline boolean
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  player uuid := competition_private.require_player();
  rule competition_private.rules%rowtype;
  result public.puzzle_results%rowtype;
  moment timestamptz := competition_private.clock();
  started timestamptz;
  eligible boolean;
  steps integer;
  inserted boolean;
begin
  if p_user_id is distinct from player then
    raise exception using errcode = '42501', message = 'This result belongs to another account.';
  end if;
  perform competition_private.require_open_day(p_day);
  select * into strict rule from competition_private.rules where puzzle_day = p_day;
  if p_version is distinct from 1
    or p_hints is null or p_hints not between 0 and 32
    or p_attempts is null or p_attempts not between 1 and 2000
    or p_mistakes is null or p_mistakes not between 0 and p_attempts - 1
    or (not rule.count_mistakes and p_mistakes <> 0)
    or p_elapsed_ms is null or p_elapsed_ms not between 0 and 604800000
    or p_offline is null then
    raise exception using errcode = '22023', message = 'Invalid puzzle activity.';
  end if;
  select started_at into started from competition_private.puzzle_sessions
    where user_id = player and puzzle_day = p_day;
  eligible := not p_offline and started is not null and p_elapsed_ms > 0
    and p_elapsed_ms <= extract(epoch from moment - started) * 1000 + 2000;
  if rule.efficiency_bands is null then
    steps := p_attempts - 1;
  else
    select count(*) into steps from unnest(rule.efficiency_bands) as limit_value where p_attempts > limit_value;
  end if;
  insert into public.puzzle_results (
    user_id, puzzle_day, puzzle_type, accuracy_score, speed_score,
    hints_used, mistakes, attempts, elapsed_active_ms, scoring_version, speed_eligible, completed_at
  ) values (
    player, p_day, rule.puzzle_type,
    greatest(0, 70 - 8*p_hints - 4*p_mistakes - steps*rule.efficiency_step),
    case when eligible then round(30 * least(1, rule.target_ms::numeric / p_elapsed_ms))::integer else 0 end,
    p_hints, p_mistakes, p_attempts, p_elapsed_ms, p_version, eligible, moment
  ) on conflict (user_id, puzzle_day) do nothing returning * into result;
  inserted := found;
  if inserted then
    update public.scoreboard_updates set revision = revision + 1 where id = 1;
  else
    select * into strict result from public.puzzle_results where user_id = player and puzzle_day = p_day;
  end if;
  return jsonb_build_object('duplicate', not inserted, 'result', to_jsonb(result));
end;
$$;

create function public.get_leaderboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  leaderboard jsonb;
  open_days integer;
begin
  perform competition_private.require_player();
  select coalesce(max(puzzle_day),0) into open_days from competition_private.rules
    where make_date(2026,12,puzzle_day) <= (competition_private.clock() at time zone 'America/New_York')::date;
  select jsonb_agg(jsonb_build_object('slug', roster.slug, 'name', coalesce(p.display_name, roster.name), 'days',
    coalesce((select jsonb_agg(jsonb_build_object('day',r.puzzle_day,'points',r.score,'hints',r.hints_used,'elapsedMs',r.elapsed_active_ms) order by r.puzzle_day)
      from public.puzzle_results r where r.user_id=p.id and r.puzzle_day<=open_days),'[]'::jsonb)) order by roster.name)
  into leaderboard
  from (values ('upasana','Upasana'),('ramyani','Ramyani'),('priya','Priya'),('savani','Savani'),('shreya','Shreya')) roster(slug,name)
    left join public.profiles p on p.player_slug=roster.slug;
  return jsonb_build_object('players',leaderboard,'openDays',open_days);
end;
$$;

revoke execute on function public.begin_puzzle(integer), public.submit_puzzle_result(uuid,integer,integer,integer,integer,integer,integer,boolean), public.get_leaderboard() from public, anon, authenticated;
grant execute on function public.begin_puzzle(integer), public.submit_puzzle_result(uuid,integer,integer,integer,integer,integer,integer,boolean), public.get_leaderboard() to authenticated;

do $$ begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime') then
    alter publication supabase_realtime add table public.scoreboard_updates;
  end if;
end $$;
commit;
