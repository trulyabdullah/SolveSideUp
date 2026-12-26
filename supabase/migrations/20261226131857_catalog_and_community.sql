-- Shared platform facts never contain submissions or private edits.
create table public.problem_catalog(
    problem_key text primary key, title text not null, topics text[] not null default '{}',
    platform_difficulty text, source text not null, fetched_at timestamptz not null default now()
);
alter table public.problem_catalog enable row level security;
revoke all on public.problem_catalog from public,anon,authenticated;
grant select on public.problem_catalog to authenticated;
create policy "Browse catalog" on public.problem_catalog for select to authenticated using(true);
insert into public.problem_catalog(problem_key,title,topics,platform_difficulty,source) values
('leetcode:two-sum','Two Sum','{Arrays,"Hash table"}','Easy','curated'),
('leetcode:binary-search','Binary Search','{Arrays,"Binary search"}','Easy','curated'),
('leetcode:valid-parentheses','Valid Parentheses','{Strings,Stack}','Easy','curated'),
('leetcode:climbing-stairs','Climbing Stairs','{"Dynamic programming",Math}','Easy','curated'),
('leetcode:course-schedule','Course Schedule','{Graphs,"Topological sort"}','Medium','curated'),
('leetcode:merge-intervals','Merge Intervals','{Sorting,Intervals}','Medium','curated'),
('leetcode:valid-palindrome','Valid Palindrome','{Strings,"Two pointers"}','Easy','curated'),
('leetcode:jump-game','Jump Game','{Arrays,Greedy}','Medium','curated');

alter function practice_private.problem_key(text) rename to base_problem_key;
create function practice_private.problem_key(link text) returns text
language plpgsql immutable set search_path='' as $$
declare
    canonical text := practice_private.base_problem_key(link);
    match text[];
begin
    match := coalesce(regexp_match(link,'^https?://(?:www\.)?codeforces\.com/contest/([0-9]+)/problem/([0-9]+)/?([?#].*)?$','i'),
                    regexp_match(link,'^https?://(?:www\.)?codeforces\.com/problemset/problem/([0-9]+)/([0-9]+)/?([?#].*)?$','i'));
    if match is not null then return 'codeforces:'||match[1]||'/'||match[2]; end if;
    match := regexp_match(link,'^https?://(www\.)?codechef\.com/([A-Z0-9_-]+/)?problems/([A-Z0-9_]+)/*([?#].*)?$','i');
    if match is not null then return 'codechef:' || upper(match[3]); end if;
    return canonical;
end;
$$;
revoke all on function practice_private.problem_key(text) from public,anon,authenticated;
grant execute on function practice_private.problem_key(text), practice_private.base_problem_key(text) to authenticated;

create or replace view public.practice_library with (security_invoker=true) as
select e.user_id, e.id, e.created_at, e.source_url as url, e.title, e.heading,
       e.tags, e.personal_difficulty, e.confidence, e.language,
       f.practice_day, f.logged_at, s.due_day, e.archived, s.stage, s.paused,
       coalesce(s.version,e.archive_version) as version, p.gaps, c.topics, c.platform_difficulty
from public.library_entries e
left join public.practice_events f on f.user_id=e.user_id and f.entry_id=e.id and f.kind='first_solve'
left join public.revision_schedules s on s.user_id=e.user_id and s.entry_id=e.id
left join public.revision_plans p on p.name=s.plan_name and p.version=s.plan_version
left join public.problem_catalog c on c.problem_key=practice_private.problem_key(e.source_url);

-- Owners can edit their profile, including the three independent opt-ins.
create function public.valid_profile_links(links text[]) returns boolean
language sql immutable security invoker set search_path='' as $$
 select cardinality(links)<=3 and not exists(
    select from unnest(links) x where x is null or length(x)>2048 or
    x !~* '^https?://[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+([/?#][^[:space:]\\]*)?$'
 );
$$;
revoke all on function public.valid_profile_links(text[]) from public,anon,authenticated;
grant execute on function public.valid_profile_links(text[]) to authenticated;

create table public.profiles (
    user_id uuid primary key references auth.users on delete cascade,
    handle text unique not null check(handle ~ '^[a-z][a-z0-9_]{2,23}$'),
    display_name text not null default '' check(length(display_name)<=60),
    links text[] not null default '{}' check(public.valid_profile_links(links)),
    discoverable boolean not null default false,
    activity boolean not null default false,
    ranked boolean not null default false
);
create table public.problem_lists (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users on delete cascade,
    title text not null check(length(btrim(title)) between 1 and 120),
    description text not null default '' check(length(description)<=1000),
    published boolean not null default false,
    published_at timestamptz,
    updated_at timestamptz not null default now()
);
create index lists_by_owner on public.problem_lists(user_id,updated_at desc);
create table practice_private.list_items (
    list_id uuid not null references public.problem_lists on delete cascade,
    entry_id uuid not null references public.library_entries on delete cascade,
    position int not null check (position>=1),
    public_title text not null check(length(btrim(public_title)) between 1 and 200),
    primary key(list_id,position), unique(list_id,entry_id)
);
create index items_by_entry on practice_private.list_items(entry_id);
create table public.follows (
    follower uuid not null references auth.users on delete cascade,
    following uuid not null references public.profiles on delete cascade,
    primary key(follower,following), check(follower<>following)
);
create index follows_by_target on public.follows(following);
alter table public.profiles enable row level security;
alter table public.problem_lists enable row level security;
alter table practice_private.list_items enable row level security;
alter table public.follows enable row level security;
revoke all on public.profiles,public.problem_lists,practice_private.list_items,public.follows from public,anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.problem_lists,public.follows to authenticated;
create policy "Own profile" on public.profiles for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy "Own lists" on public.problem_lists for select to authenticated using(user_id=(select auth.uid()));
create policy "My follows" on public.follows for select to authenticated using(follower=(select auth.uid()));

-- Private writes resolve the owner from auth, never from the submitted list.
create function practice_private.edit_community(p_owner uuid,p_action text,p_input jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
    actor uuid:=auth.uid();
    target uuid;
    list_key uuid:=(p_input->>'id')::uuid;
    publish boolean:=coalesce((p_input->>'published')::boolean,false);
    count_items int;
begin
    if actor is null or p_owner is distinct from actor then raise insufficient_privilege; end if;
    if p_action in ('follow','unfollow') then
        select user_id into target from public.profiles
        where handle=p_input->>'handle' and (discoverable or p_action='unfollow');
        if target is null or target=actor then raise exception 'Profile unavailable.' using errcode='22023'; end if;
        if p_action='follow' then
            insert into public.follows values(actor,target) on conflict do nothing;
        else delete from public.follows where follower=actor and following=target;
        end if;
        return actor;
    end if;
    if p_action is distinct from 'save_list' or jsonb_typeof(p_input->'items') is distinct from 'array'
       or jsonb_array_length(p_input->'items')>500 then raise exception 'Invalid list.' using errcode='22023'; end if;
    if publish and (jsonb_array_length(p_input->'items')=0 or not exists(select from public.profiles where user_id=actor))
        then raise exception 'Set a username and add a problem before publishing.' using errcode='22023'; end if;
    if list_key is null then
        insert into public.problem_lists(user_id,title,description,published,published_at)
        values(actor,btrim(p_input->>'title'),coalesce(p_input->>'description',''),publish,case when publish then now() end)
        returning id into list_key;
    else
        update public.problem_lists set title=btrim(p_input->>'title'),description=coalesce(p_input->>'description',''),
            published=publish,published_at=case when publish then coalesce(published_at,now()) end,updated_at=now()
        where id=list_key and user_id=actor;
        if not found then raise insufficient_privilege; end if;
        delete from practice_private.list_items where list_id=list_key;
    end if;
    insert into practice_private.list_items(list_id,entry_id,position,public_title)
        select list_key,e.id,i.n,btrim(i.item->>'title')
        from jsonb_array_elements(p_input->'items') with ordinality i(item,n)
        join public.library_entries e on e.id=(i.item->>'id')::uuid and e.user_id=actor;
    get diagnostics count_items=row_count;
    if count_items<>jsonb_array_length(p_input->'items') then raise insufficient_privilege; end if;
    return list_key;
end;
$$;
create function public.edit_community(p_owner uuid,p_action text,p_input jsonb) returns uuid
language sql security invoker set search_path='' as $$
    select practice_private.edit_community(p_owner,p_action,p_input);
$$;
revoke all on function public.edit_community(uuid,text,jsonb),practice_private.edit_community(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.edit_community(uuid,text,jsonb),practice_private.edit_community(uuid,text,jsonb) to authenticated;

create table practice_private.scores (
    user_id uuid not null references auth.users on delete cascade,
    problem_id uuid not null references practice_private.problems on delete cascade,
    practice_day date not null,
    points smallint not null check(points between 1 and 3),
    rule_version int not null,
    primary key(user_id,problem_id)
);
create index scores_by_week on practice_private.scores(practice_day,user_id);
create index scores_by_problem on practice_private.scores(problem_id);
alter table practice_private.scores enable row level security;
revoke all on practice_private.scores from public,anon,authenticated;
create table public.badge_definitions (
    code text primary key, title text not null, rule_version int not null
);
insert into public.badge_definitions values ('streak10','10-day streak',1),('streak100','100-day streak',1),
    ('solves50','50 problems solved',1),('topics20','20 topics practiced',1);
create table public.badge_awards (
    user_id uuid not null references auth.users on delete cascade,
    code text not null references public.badge_definitions,
    rule_version int not null,earned_on date not null, visible boolean not null default false,
    primary key(user_id,code)
);
create index awards_by_badge on public.badge_awards(code);
alter table public.badge_definitions enable row level security;
alter table public.badge_awards enable row level security;
revoke all on public.badge_definitions,public.badge_awards from public,anon,authenticated;
grant select on public.badge_definitions,public.badge_awards to authenticated;
grant update(visible) on public.badge_awards to authenticated;
create policy "Read badge rules" on public.badge_definitions for select to authenticated using(true);
create policy "See my awards" on public.badge_awards for select to authenticated using(user_id=(select auth.uid()));
create policy "Show my badges" on public.badge_awards for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create function practice_private.apply_awards(actor uuid) returns void language plpgsql
security invoker set search_path='' as $$
begin
    -- Earliest qualifying day is stable even if a badge is introduced later.
    with days as (
        select distinct practice_day as d from public.practice_events where user_id=actor
    ), runs as (
        select d,d-row_number() over(order by d)::int as group_id from days
    ), chains as (
        select d,row_number() over(partition by group_id order by d) as n from runs
    ), topics as (
        select t,min(f.practice_day) as d from public.practice_events f
        join public.library_entries e on f.entry_id=e.id
        join public.problem_catalog c on c.problem_key=practice_private.problem_key(e.source_url)
        cross join lateral unnest(c.topics) t
        where f.user_id=actor group by t
    ), dates(code,d) as (values
        ('streak10',(select min(d) from chains where n=10)),
        ('streak100',(select min(d) from chains where n=100)),
        ('solves50',(select practice_day from practice_private.scores where user_id=actor order by practice_day offset 49 limit 1)),
        ('topics20',(select d from topics order by d offset 19 limit 1))
    )
    insert into public.badge_awards(user_id,code,rule_version,earned_on)
    select actor,b.code,b.rule_version,dates.d from dates join public.badge_definitions b using(code)
    where dates.d is not null on conflict do nothing;
end;
$$;
create function practice_private.credit_attempt() returns trigger language plpgsql
security invoker set search_path='' as $$
begin
    if new.kind='first_solve' then
        insert into practice_private.scores(user_id,problem_id,practice_day,points,rule_version)
        select new.user_id,e.problem_id,new.practice_day,
            case c.platform_difficulty when 'Hard' then 3 when 'Medium' then 2 else 1 end,1
        from public.library_entries e left join public.problem_catalog c on c.problem_key=practice_private.problem_key(e.source_url)
        where e.id=new.entry_id on conflict do nothing;
    end if;
    perform practice_private.apply_awards(new.user_id);
    return new;
end;
$$;
revoke all on function practice_private.credit_attempt(),practice_private.apply_awards(uuid) from public,anon,authenticated;
create trigger credit_attempt after insert on public.practice_events
    for each row execute function practice_private.credit_attempt();

insert into practice_private.scores(user_id,problem_id,practice_day,points,rule_version)
    select e.user_id,e.problem_id,f.practice_day,case c.platform_difficulty when 'Hard' then 3 when 'Medium' then 2 else 1 end,1
    from public.library_entries e join public.practice_events f on f.entry_id=e.id
    left join public.problem_catalog c on c.problem_key=practice_private.problem_key(e.source_url)
    where f.kind='first_solve' on conflict do nothing;
do $$ declare u uuid; begin
    for u in select distinct user_id from public.practice_events loop perform practice_private.apply_awards(u); end loop;
end; $$;

-- No raw account IDs, private titles, tags, confidence or languages leave the
-- owner-only view. Check current publication settings on every request.
create function practice_private.community(p_page text,p_key text,p_offset int)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
    actor uuid:=auth.uid();
    page_start int:=greatest(0,p_offset);
    start_date date:=date_trunc('week',now() at time zone 'UTC')::date;
    result jsonb;
begin
    if p_page='profile' then
        select jsonb_build_object('handle',p.handle,'name',p.display_name,'links',p.links,
         'following',exists(select from public.follows f where f.follower=actor and f.following=p.user_id),
         'badges',coalesce((select jsonb_agg(b.title order by b.title) from public.badge_awards a
             join public.badge_definitions b using(code) where a.user_id=p.user_id and a.visible),'[]'),
         'lists',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'title',l.title) order by l.updated_at desc)
             from public.problem_lists l where l.user_id=p.user_id and l.published),'[]'))
        into result from public.profiles p where p.discoverable and p.handle=p_key;
        return result;
    elsif p_page='list' then
        select jsonb_build_object('title',l.title,'description',l.description,'handle',p.handle,
            'items',(select jsonb_agg(jsonb_build_object('title',i.public_title,'url',e.source_url) order by i.position)
                     from practice_private.list_items i join public.library_entries e on e.id=i.entry_id
                     where i.list_id=l.id and e.user_id=l.user_id))
        into result from public.problem_lists l join public.profiles p using(user_id)
        where l.id=p_key::uuid and l.published;
        return result;
    elsif p_page='own_lists' and actor is not null then
        select jsonb_agg(jsonb_build_object('id',l.id,'title',l.title,'description',l.description,'published',l.published,
          'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.entry_id,'title',i.public_title) order by i.position)
                     from practice_private.list_items i where i.list_id=l.id),'[]')) order by l.updated_at desc)
        into result from public.problem_lists l where l.user_id=actor;
    elsif p_page='discover' then
        select jsonb_agg(r) into result from (
            select p.handle,p.display_name as name,
             exists(select from public.follows f where f.follower=actor and f.following=p.user_id) as following
            from public.profiles p where p.discoverable and p.user_id is distinct from actor
                and p.handle like lower(left(coalesce(p_key,''),24))||'%'
            order by p.handle limit 20 offset page_start) r;
    elsif p_page='feed' and actor is not null then
        select jsonb_agg(r) into result from (
            select p.handle, l.title, l.id as list_id,l.published_at as happened
              from public.follows f join public.problem_lists l on l.user_id=f.following
              join public.profiles p on p.user_id=l.user_id
              where f.follower=actor and l.published
            union all
            select p.handle, coalesce(c.title,'a problem'),null,v.logged_at
              from public.follows f join public.profiles p on p.user_id=f.following
              join public.practice_events v on v.user_id=p.user_id
              join public.library_entries e on e.id=v.entry_id
              left join public.problem_catalog c on c.problem_key=practice_private.problem_key(e.source_url)
              where f.follower=actor and p.activity and v.kind='first_solve' and not e.archived
            order by happened desc,handle,title,list_id limit 20 offset page_start
        ) r;
    elsif p_page in ('weekly','comparison') then
        if p_key<>'' then start_date:=date_trunc('week',p_key::date::timestamp)::date; end if;
        with totals as (
            select p.handle,coalesce(sum(s.points),0) as points
            from public.profiles p left join practice_private.scores s on s.user_id=p.user_id
             and s.practice_day between start_date and start_date+6
            where p.ranked and (p_page='weekly' or p.user_id=actor or exists(
             select from public.follows f where f.follower=actor and f.following=p.user_id))
            group by p.handle
        )
        select jsonb_agg(r) into result from (
            select handle,points,rank() over(order by points desc) as rank
            from totals order by points desc,handle limit 20 offset page_start
        ) r;
    else raise insufficient_privilege;
    end if;
    return coalesce(result,'[]');
end;
$$;
create function public.community(p_page text,p_key text default '',p_offset int default 0)
returns jsonb language sql stable security invoker set search_path='' as $$
    select practice_private.community(p_page,p_key,p_offset);
$$;
grant usage on schema practice_private to anon;
revoke all on function public.community(text,text,int),practice_private.community(text,text,int) from public,anon,authenticated;
grant execute on function public.community(text,text,int),practice_private.community(text,text,int) to authenticated,anon;
