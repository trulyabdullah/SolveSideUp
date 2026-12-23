create table public.account_settings (
    user_id uuid primary key references auth.users(id) on delete cascade,
    time_zone text not null
);

alter table public.account_settings enable row level security;

revoke all on table public.account_settings from public, anon, authenticated;

grant select (user_id, time_zone),
      insert (user_id, time_zone),
      update (time_zone)
on table public.account_settings to authenticated;

create policy "Read my settings"
on public.account_settings for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Create my settings"
on public.account_settings for insert
to authenticated
with check (
    user_id = (select auth.uid())
    and time_zone in (select name from pg_catalog.pg_timezone_names)
);

create policy "Change my time zone"
on public.account_settings for update
to authenticated
using (user_id = (select auth.uid()))
with check (
    user_id = (select auth.uid())
    and time_zone in (select name from pg_catalog.pg_timezone_names)
);