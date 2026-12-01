begin;

alter table public.calendar_customizations add column pdf_options jsonb;

create function public.save_calendar_pdf_options(p_friend text, p_options jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not competition_private.is_calendar_admin() then
    raise exception using errcode = '42501', message = 'Calendar admin access is required.';
  end if;
  if jsonb_typeof(p_options) is distinct from 'object' or octet_length(p_options::text) > 4096 then
    raise exception using errcode = '22023', message = 'Invalid gallery layout.';
  end if;
  if exists (select 1 from jsonb_each(p_options) where key !~ '^([1-9]|1[0-9]|2[0-4])$'
    or jsonb_typeof(value -> 'photo') is distinct from 'boolean'
    or jsonb_typeof(value -> 'caption') is distinct from 'boolean'
    or jsonb_typeof(value -> 'theme') is distinct from 'boolean') then
    raise exception using errcode = '22023', message = 'Invalid gallery layout.';
  end if;
  insert into public.calendar_customizations(friend, pdf_options) values (p_friend, p_options)
    on conflict (friend) do update set pdf_options = excluded.pdf_options;
  return p_options;
end;
$$;

revoke execute on function public.save_calendar_pdf_options(text, jsonb) from public, anon, authenticated;
grant execute on function public.save_calendar_pdf_options(text, jsonb) to authenticated;

commit;
