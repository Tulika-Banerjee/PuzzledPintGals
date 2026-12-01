-- Let the server-side code generator find the Auth identity for a calendar.
grant select (id, player_slug) on public.profiles to service_role;
