-- Private plan versions can be shared across an owner's selected entries.
alter table public.revision_plans add column owner_id uuid references auth.users(id) on delete cascade;
create index plans_by_owner on public.revision_plans(owner_id,version);
drop policy "Read shared revision plans" on public.revision_plans;
create policy "Read default and own plans" on public.revision_plans for select to authenticated
    using (owner_id is null or owner_id = (select auth.uid()));
alter table public.library_entries add column archived boolean not null default false;
alter table public.library_entries add column archive_version integer not null default 0;

create or replace view public.practice_library with (security_invoker=true) as
select e.user_id, e.id, e.created_at, e.source_url as url, e.title, e.heading,
       e.tags, e.personal_difficulty, e.confidence, e.language,
       f.practice_day, f.logged_at, s.due_day, e.archived, s.stage, s.paused,
       coalesce(s.version,e.archive_version) as version, p.gaps
from public.library_entries e
left join public.practice_events f on f.user_id=e.user_id and f.entry_id=e.id and f.kind='first_solve'
left join public.revision_schedules s on s.user_id=e.user_id and s.entry_id=e.id
left join public.revision_plans p on p.name=s.plan_name and p.version=s.plan_version;

-- One authenticated transaction. A stale change rejects the entire batch.
create function practice_private.change_reviews(p_owner uuid, p_action text, p_targets jsonb,
    p_date date, p_stage int, p_gaps int[]) returns int
language plpgsql security definer set search_path='' as $$
declare
    actor uuid := auth.uid();
    zone text;
    today date;
    target record;
    item public.library_entries%rowtype;
    sched public.revision_schedules%rowtype;
    has_schedule boolean;
    gaps_for_entry int[];
    next_stage int;
    next_date date;
    new_version int;
    changed int := 0;
begin
    if actor is null or actor is distinct from p_owner then
        raise exception 'Sign in again.' using errcode='42501';
    end if;
    select time_zone into strict zone from public.account_settings where user_id=actor for update;
    today := (statement_timestamp() at time zone zone)::date;
    if p_action is null or p_action not in ('solved','need_help','move','pause','resume','restart','plan','archive','restore')
        or jsonb_typeof(p_targets) is distinct from 'array'
        or jsonb_array_length(p_targets) not between 1 and 500
        or (p_action <> 'plan' and jsonb_array_length(p_targets) <> 1) then
        raise exception 'Select an entry and action.' using errcode='22023';
    end if;
    if p_action='plan' then
        if p_gaps is null or cardinality(p_gaps) not between 1 and 24 or array_ndims(p_gaps)<>1
           or array_lower(p_gaps,1)<>1 or array_position(p_gaps,null) is not null
           or not (0 < all(p_gaps) and 3650 >= all(p_gaps)) then
            raise exception 'Choose 1–24 gaps, each between 1 and 3650 days.' using errcode='22023';
        end if;
        select coalesce(max(version),0)+1 into new_version from public.revision_plans where owner_id=p_owner;
        insert into public.revision_plans(name,version,gaps,owner_id)
          values ('custom-'||actor,new_version,p_gaps,actor);
    end if;
    for target in select * from jsonb_to_recordset(p_targets) as x(id uuid, version int) order by id loop
        select * into item from public.library_entries where user_id=actor and id=target.id for update;
        if not found then raise exception 'Entry unavailable.' using errcode='42501'; end if;
        select * into sched from public.revision_schedules where user_id=actor and entry_id=target.id for update;
        has_schedule := found;
        if target.version is distinct from coalesce(sched.version,item.archive_version) then
            raise exception 'This entry changed in another tab. Reload to see its latest schedule.' using errcode='P0001';
        end if;
        if p_action in ('archive','restore') then
            update public.library_entries set archived=p_action='archive',archive_version=archive_version+1 where id=item.id;
            update public.revision_schedules set version=version+1 where entry_id=item.id;
            changed := changed + 1;
            continue;
        end if;
        if item.archived or not has_schedule then
            raise exception 'Choose an active solved entry.' using errcode='22023';
        end if;
        select gaps into strict gaps_for_entry from public.revision_plans
            where name=sched.plan_name and version=sched.plan_version;
        next_stage := sched.stage;
        next_date := sched.due_day;
        if p_action in ('solved','need_help') then
            if sched.paused or sched.due_day>today then
                raise exception 'This review is not due.' using errcode='22023';
            end if;
            if p_action='need_help' then
                next_date := coalesce(p_date,today+1);
                if next_date<=today then raise exception 'Choose a future retry date.' using errcode='22023'; end if;
            else
                next_stage := least(sched.stage+1,cardinality(gaps_for_entry)-1);
                next_date := today + gaps_for_entry[next_stage+1];
            end if;
            insert into public.practice_events(user_id,entry_id,kind,outcome,practice_day,time_zone,original_due_day)
                values(actor,item.id,'review',p_action,today,zone,sched.due_day);
        elsif p_action='pause' then
            sched.paused := true;
        elsif p_action='restart' then
            next_stage := 0;
            next_date := today+gaps_for_entry[1];
            sched.paused := false;
        else
            if p_action='plan' then
                sched.plan_name := 'custom-'||actor;
                sched.plan_version := new_version;
                gaps_for_entry := p_gaps;
            end if;
            if p_action in ('resume','plan') then
                next_stage := p_stage;
                sched.paused := false;
            end if;
            if next_stage is null or next_stage not between 0 and cardinality(gaps_for_entry)-1 or p_date is null or p_date<today then
                raise exception 'Choose a valid stage and a date from today onwards.' using errcode='22023';
            end if;
            next_date := p_date;
        end if;
        if not isfinite(next_date) then raise exception 'Choose a calendar date.' using errcode='22023'; end if;
        update public.revision_schedules set stage=next_stage, due_day=next_date, paused=sched.paused,
            plan_name=sched.plan_name, plan_version=sched.plan_version, version=version+1
        where entry_id=item.id and user_id=actor;
        changed := changed+1;
    end loop;
    return changed;
end;
$$;
create function public.change_reviews(p_owner uuid,p_action text,p_targets jsonb,
    p_date date default null,p_stage int default null,p_gaps int[] default null)
returns int language sql security invoker set search_path='' as $$
    select practice_private.change_reviews(p_owner,p_action,p_targets,p_date,p_stage,p_gaps);
$$;
revoke all on function public.change_reviews(uuid,text,jsonb,date,int,int[]),
    practice_private.change_reviews(uuid,text,jsonb,date,int,int[]) from public,anon,authenticated;
grant execute on function public.change_reviews(uuid,text,jsonb,date,int,int[]),
    practice_private.change_reviews(uuid,text,jsonb,date,int,int[]) to authenticated;
