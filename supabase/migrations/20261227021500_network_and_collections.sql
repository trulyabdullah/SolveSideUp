-- A Google identity can exist before onboarding. A configured journal must have a username.
-- Keep existing private profiles and sharing choices unchanged on retries.
create or replace function public.finish_setup(p_owner uuid,p_zone text,p_handle text,p_name text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or p_owner is distinct from auth.uid() then raise insufficient_privilege; end if;
 if p_handle is null or p_handle !~ '^[a-z][a-z0-9_]{2,23}$' then
   raise exception 'Choose a valid username.' using errcode='22023';
 end if;
 insert into public.profiles(user_id,handle,display_name) values (p_owner,p_handle,btrim(coalesce(p_name,'')))
 on conflict(user_id) do nothing;
 insert into public.account_settings(user_id,time_zone) values(p_owner,p_zone)
 on conflict(user_id) do update set time_zone=excluded.time_zone;
end;
$$;

create policy "Username before setup" on public.account_settings as restrictive for insert to authenticated
 with check (exists(select 1 from public.profiles p where p.user_id=(select auth.uid())));
alter table public.follows add constraint follower_has_profile foreign key(follower)
 references public.profiles(user_id) on delete cascade not valid;

-- Only the caller can read either direction. A follow discloses a handle to the
-- other party. Private profile details, email, IDs and other edges stay hidden.
create function practice_private.my_network(p_tab text,p_offset integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 people jsonb;
begin
 if actor is null then raise insufficient_privilege; end if;
 if p_tab is null or p_tab not in ('following','followers') then
  raise exception 'Unknown list' using errcode='22023';
 end if;
 select coalesce(jsonb_agg(person order by person.handle),'[]'::jsonb) into people from (
  select p.handle,case when p.discoverable then p.display_name else '' end as name,
   p.discoverable,exists(select 1 from public.follows f where f.follower=actor and f.following=p.user_id) as following
  from public.profiles p join public.follows edge
   on (p_tab='following' and edge.follower=actor and edge.following=p.user_id)
   or (p_tab='followers' and edge.following=actor and edge.follower=p.user_id)
  order by p.handle limit 20 offset greatest(0,p_offset)
 ) person;
 return jsonb_build_object('people',people,
   'following',(select count(*) from public.follows where follower=actor),
   'followers',(select count(*) from public.follows where following=actor));
end;
$$;
create function public.my_network(p_tab text, p_offset integer default 0)
returns jsonb language sql stable security invoker set search_path='' as $$
 select practice_private.my_network(p_tab,p_offset);
$$;
revoke all on function public.my_network(text,integer),practice_private.my_network(text,integer) from public,anon,authenticated;
grant execute on function public.my_network(text,integer),practice_private.my_network(text,integer) to authenticated;

-- Fill out three tiers each for practice volume, recall and consistency.
insert into public.badge_definitions(code,title,rule_version) values
 ('solves10','Ten solves',1),('review10','Ten recalls',1),('review50','Fifty recalls',1),('streak30','30-day streak',1);
alter function practice_private.apply_awards(uuid) rename to awards_v2;
create function practice_private.apply_awards(actor uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
 perform practice_private.awards_v2(actor);
 with days as (
  select distinct practice_day d from public.practice_events where user_id=actor
 ), runs as (
  select d,d-row_number() over(order by d)::integer as grp from days
 ), streaks as (
  select d,row_number() over(partition by grp order by d) n from runs
 ), recalls as (
  select practice_day as d,row_number() over(order by practice_day) n from public.practice_events
   where user_id=actor and kind='review' and outcome='solved'
 ), milestones(code,d) as (values
  ('solves10',(select practice_day from practice_private.scores where user_id=actor order by practice_day offset 9 limit 1)),
  ('review10',(select d from recalls where n=10)),
  ('review50',(select d from recalls where n=50)),
  ('streak30',(select min(d) from streaks where n=30)))
 insert into public.badge_awards(user_id,code,rule_version,earned_on)
 select actor,b.code,b.rule_version,m.d from milestones m join public.badge_definitions b using(code)
 where m.d is not null on conflict do nothing;
end;
$$;
revoke all on function practice_private.apply_awards(uuid) from public,anon,authenticated;
do $$ declare u uuid; begin
 for u in select distinct user_id from public.practice_events loop perform practice_private.apply_awards(u); end loop;
end; $$;
