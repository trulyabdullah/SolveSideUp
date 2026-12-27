-- Existing users retain their choices. New profile disclosures start off.
alter table public.profiles
 add column share_stats boolean not null default false,
 add column share_calendar boolean not null default false,
 add column share_network boolean not null default false;

create function practice_private.handle_available(candidate text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and candidate ~ '^[a-z][a-z0-9_]{2,23}$'
 and not exists(select from public.profiles where handle=candidate and user_id<>auth.uid());
$$;
create function public.handle_available(candidate text) returns boolean
language sql stable security invoker set search_path='' as $$
 select practice_private.handle_available(candidate);
$$;
-- All-or-nothing setup. The existing owner policies and constraints apply.
create function public.finish_setup(p_owner uuid,p_zone text,p_handle text,p_name text) returns void
language plpgsql security invoker set search_path='' as $$
begin
 insert into public.account_settings(user_id,time_zone) values(p_owner,p_zone);
 insert into public.profiles(user_id,handle,display_name) values(p_owner,p_handle,btrim(p_name));
end;
$$;
revoke all on function public.handle_available(text),practice_private.handle_available(text),public.finish_setup(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.handle_available(text),practice_private.handle_available(text),public.finish_setup(uuid,text,text,text) to authenticated;

insert into public.badge_definitions(code,title,rule_version) values
 ('first','First Commit',1),('recall','Recall',1),('comeback','Comeback',1),('platforms3','Cross-platform',1);
alter function practice_private.apply_awards(uuid) rename to previous_awards;
create function practice_private.apply_awards(actor uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
 perform practice_private.previous_awards(actor);
 with attempts as (
  select f.*, (regexp_match(lower(e.source_url),'^https?://(?:www\.)?(leetcode\.com|codeforces\.com|codechef\.com|atcoder\.jp|hackerrank\.com)(?:/|$)'))[1] as platform
  from public.practice_events f join public.library_entries e on e.id=f.entry_id where f.user_id=actor
 ), platforms as (
  select min(practice_day) d from attempts where kind='first_solve' and platform is not null group by platform
 ), milestones(code,d) as (values
  ('first',(select min(practice_day) from attempts where kind='first_solve')),
  ('recall',(select min(practice_day) from attempts where kind='review' and outcome='solved')),
  ('comeback',(select min(a.practice_day) from attempts a where a.kind='review' and a.outcome='solved'
        and exists(select from attempts h where h.entry_id=a.entry_id and h.outcome='need_help'
         and (h.logged_at<a.logged_at or (h.logged_at=a.logged_at and h.practice_day<a.practice_day))))),
  ('platforms3',(select d from platforms order by d offset 2 limit 1)))
 insert into public.badge_awards(user_id,code,rule_version,earned_on)
 select actor,b.code,b.rule_version,m.d from milestones m join public.badge_definitions b using(code)
 where m.d is not null on conflict do nothing;
end;
$$;
revoke all on function practice_private.apply_awards(uuid) from public,anon,authenticated;
do $$ declare u uuid; begin
 for u in select distinct user_id from public.practice_events loop perform practice_private.apply_awards(u); end loop;
end; $$;

-- Reuse the existing minimal projections. Anonymous visitors cannot call the old reader.
alter function practice_private.community(text,text,int) rename to base_community;
revoke all on function practice_private.base_community(text,text,int) from public,anon,authenticated;
create function practice_private.community(p_page text,p_key text,p_offset int)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 p public.profiles%rowtype;
 start_day date;
 local_today date;
 result jsonb;
begin
 if p_page in ('weekly','comparison') then
  start_day:=date_trunc('week',coalesce(nullif(p_key,'')::date,(now() at time zone 'UTC')::date)::timestamp)::date;
  with totals as (
   select t.handle,t.user_id=actor as mine,t.discoverable,coalesce(sum(s.points),0) as points,count(s.problem_id) as solved
   from public.profiles t left join practice_private.scores s on s.user_id=t.user_id
    and s.practice_day between start_day and start_day+6
   where t.ranked and (p_page='weekly' or t.user_id=actor or exists(
     select from public.follows f where f.follower=actor and f.following=t.user_id))
   group by t.user_id
  )
  select jsonb_agg(r) into result from (
   select *,rank() over(order by points desc) as rank from totals
   order by points desc,handle limit 20 offset greatest(0,p_offset)
  ) r;
  return coalesce(result,'[]'::jsonb);
 end if;
 if p_page='list' and p_key !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then return null; end if;
 result:=practice_private.base_community(p_page,p_key,p_offset);
 if p_page<>'profile' or result is null then return result; end if;
 select * into strict p from public.profiles where handle=p_key and discoverable;
 result:=result||jsonb_build_object('mine',p.user_id=actor);
 if p.share_network then
   result:=result||jsonb_build_object('followers',(select count(*) from public.follows where following=p.user_id),
   'following_count',(select count(*) from public.follows where follower=p.user_id));
 end if;
 select (now() at time zone time_zone)::date into local_today from public.account_settings where user_id=p.user_id;
 if p.share_stats then
   with days as (select distinct practice_day d from public.practice_events where user_id=p.user_id),
   numbered as (select d,d+row_number() over(order by d desc)::int grp from days)
   select result||jsonb_build_object('solved',(select count(*) from practice_private.scores where user_id=p.user_id),
    'streak',coalesce((select count(*) from numbered group by grp having max(d)>=local_today-1 order by max(d) desc limit 1),0)) into result;
 end if;
 if p.share_calendar then
   select result||jsonb_build_object('activity_days',coalesce(jsonb_object_agg(d,n),'{}'::jsonb),'today',local_today)
    into result from (select practice_day d,count(*) n from public.practice_events
      where user_id=p.user_id and practice_day between local_today-370 and local_today group by practice_day) activity;
 end if;
 return result;
end;
$$;
revoke all on function practice_private.community(text,text,int) from public,anon,authenticated;
grant execute on function practice_private.community(text,text,int) to anon,authenticated;
create or replace function public.community(p_page text,p_key text default '',p_offset int default 0)
returns jsonb language sql stable security invoker set search_path='' as $$
 select practice_private.community(p_page,p_key,p_offset);
$$;

-- A fresh session for the same user is required after starting deletion.
-- Never accept a caller-supplied target user. Confirmation is a separate RPC.
create table practice_private.deletion_requests (
 user_id uuid primary key references auth.users on delete cascade,
 original_session uuid not null, requested_at timestamptz not null default clock_timestamp()
);
revoke all on practice_private.deletion_requests from public,anon,authenticated;
alter table practice_private.deletion_requests enable row level security;
create function practice_private.account_removal(p_step text,p_confirm text) returns boolean
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 sid uuid:=(auth.jwt()->>'session_id')::uuid;
 signed_in timestamptz;
 pending practice_private.deletion_requests%rowtype;
 owned uuid[];
begin
 select created_at into signed_in from auth.sessions where user_id=actor and id=sid
 and (not_after is null or not_after>now());
 if signed_in is null then raise insufficient_privilege; end if;
 if p_step='begin' then
   insert into practice_private.deletion_requests(user_id,original_session) values(actor,sid)
    on conflict(user_id) do update set original_session=sid,requested_at=clock_timestamp();
   return true;
 end if;
 if p_step='cancel' then
   delete from practice_private.deletion_requests where user_id=actor;
   return true;
 end if;
 select * into pending from practice_private.deletion_requests where user_id=actor for update;
 if not found or sid=pending.original_session or signed_in<=pending.requested_at or pending.requested_at<now()-interval '10 minutes'
   then return false; end if;
 if p_step='check' then return true; end if;
 if p_step is distinct from 'delete' or p_confirm is distinct from 'DELETE' then return false; end if;
 select array_agg(problem_id) into owned from public.library_entries where user_id=actor;
 delete from auth.users where id=actor;
 if not found then raise insufficient_privilege; end if;
 delete from practice_private.problems k where k.id=any(owned)
 and not exists(select from public.library_entries e where e.problem_id=k.id)
 and not exists(select from practice_private.scores s where s.problem_id=k.id);
 return true;
end;
$$;
create function public.account_removal(p_step text,p_confirm text default null) returns boolean
language sql security invoker set search_path='' as $$
 select practice_private.account_removal(p_step,p_confirm);
$$;
revoke all on function public.account_removal(text,text),practice_private.account_removal(text,text) from public,anon,authenticated;
grant execute on function public.account_removal(text,text),practice_private.account_removal(text,text) to authenticated;
