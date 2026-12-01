begin;

create function competition_private.is_calendar_admin() returns boolean
language sql stable set search_path = '' as $$
  select auth.uid() is not null and coalesce(auth.jwt() -> 'app_metadata' -> 'pint_calendar_admin' = 'true'::jsonb, false)
$$;

create or replace function competition_private.require_player() returns uuid
language plpgsql stable set search_path = '' as $$
declare
  player uuid := auth.uid();
begin
  if player is null or competition_private.is_calendar_admin()
    or not exists (select 1 from public.profiles p where p.id = player) then
    raise exception using errcode = '42501', message = 'A mapped player account is required.';
  end if;
  return player;
end;
$$;

create or replace function public.get_leaderboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  leaderboard jsonb;
  open_days integer;
begin
  if not competition_private.is_calendar_admin() then
    perform competition_private.require_player();
  end if;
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

create policy update_for_calendar_admin on public.scoreboard_updates for select to authenticated
  using ((select auth.jwt()) -> 'app_metadata' -> 'pint_calendar_admin' = 'true'::jsonb);

create table public.calendar_customizations (
  friend text primary key check (friend in ('upasana','ramyani','priya','savani','shreya')),
  captions jsonb not null default '{}'::jsonb,
  layout jsonb
);
alter table public.calendar_customizations enable row level security;
revoke all on public.calendar_customizations from public, anon, authenticated;
grant select on public.calendar_customizations to authenticated;
create policy customization_for_calendar_viewer on public.calendar_customizations for select to authenticated
  using ((select auth.jwt()) -> 'app_metadata' -> 'pint_calendar_admin' = 'true'::jsonb
    or friend = (select player_slug from public.profiles where id = (select auth.uid())));

create function public.save_calendar_captions(p_friend text, p_captions jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  saved jsonb;
begin
  if not competition_private.is_calendar_admin() then
    raise exception using errcode = '42501', message = 'Calendar admin access is required.';
  end if;
  if jsonb_typeof(p_captions) is distinct from 'object' or p_captions = '{}'::jsonb then
    raise exception using errcode = '22023', message = 'Enter at least one caption.';
  end if;
  if exists (select 1 from jsonb_each(p_captions) where key !~ '^([1-9]|1[0-9]|2[0-4])$'
    or jsonb_typeof(value) <> 'string' or char_length(value #>> '{}') > 80) then
    raise exception using errcode = '22023', message = 'Invalid memory captions.';
  end if;
  insert into public.calendar_customizations as config(friend, captions) values (p_friend, p_captions)
    on conflict (friend) do update set captions = config.captions || excluded.captions
    returning captions into saved;
  return saved;
end;
$$;

create function public.save_calendar_layout(p_friend text, p_layout jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not competition_private.is_calendar_admin() then
    raise exception using errcode = '42501', message = 'Calendar admin access is required.';
  end if;
  if jsonb_typeof(p_layout -> 'order') is distinct from 'array'
    or jsonb_typeof(p_layout -> 'crops') is distinct from 'object' or octet_length(p_layout::text) > 8192 then
    raise exception using errcode = '22023', message = 'Invalid calendar tile layout.';
  end if;
  if (select jsonb_agg(value order by value) from jsonb_array_elements(p_layout -> 'order'))
      is distinct from (select jsonb_agg(day order by day) from generate_series(1, 24) as day)
    or exists (select 1 from jsonb_each(p_layout -> 'crops') where key !~ '^([1-9]|1[0-9]|2[0-4])$'
      or case when jsonb_typeof(value -> 'x') = 'number' and jsonb_typeof(value -> 'y') = 'number'
        and jsonb_typeof(value -> 'zoom') = 'number' then
          (value ->> 'x')::numeric not between 0 and 1 or (value ->> 'y')::numeric not between 0 and 1
          or (value ->> 'zoom')::numeric not between 1 and 3
        else true end) then
    raise exception using errcode = '22023', message = 'Each photo must appear once, with a valid crop.';
  end if;
  insert into public.calendar_customizations(friend, layout) values (p_friend, p_layout)
    on conflict (friend) do update set layout = excluded.layout;
  return p_layout;
end;
$$;

revoke execute on function public.save_calendar_captions(text, jsonb), public.save_calendar_layout(text, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_calendar_captions(text, jsonb), public.save_calendar_layout(text, jsonb)
  to authenticated;
commit;
