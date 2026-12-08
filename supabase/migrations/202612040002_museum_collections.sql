begin;

create function public.get_museum_collection() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  exhibit jsonb;
  local_day date;
begin
  if not competition_private.is_calendar_admin() then
    perform competition_private.require_player();
  end if;
  local_day := (competition_private.clock() at time zone 'America/New_York')::date;

  select jsonb_object_agg(p.player_slug, coalesce(
    (select jsonb_agg(jsonb_build_object(
      'day', r.puzzle_day,
      'sourceDay', c.layout->'order'->(r.puzzle_day-1)
    ) order by r.puzzle_day)
    from public.puzzle_results r where r.user_id=p.id
      and make_date(2026,12,r.puzzle_day) <= local_day), '[]'::jsonb))
    into exhibit
  from public.profiles p
  left join public.calendar_customizations c on c.friend=p.player_slug;

  return coalesce(exhibit,'{}'::jsonb);
end;
$$;

revoke execute on function public.get_museum_collection() from public, anon, authenticated;
grant execute on function public.get_museum_collection() to authenticated;

commit;
