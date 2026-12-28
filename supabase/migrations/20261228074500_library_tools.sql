-- Private labels live on the entry. There is no second tag table to keep in sync.
alter table public.library_entries add column languages text[] not null default '{}';
create function practice_private.normalize_labels() returns trigger
language plpgsql security invoker set search_path='' as $$
declare
    labels text[];
begin
    for field_no in 1..2 loop
        select coalesce(array_agg(label order by first_seen),'{}') into labels from (
            select label,min(n) first_seen from (
                select lower(regexp_replace(part,'^[[:space:]]+|[[:space:]]+$','','g')) label,n
                from unnest(case when field_no=1 then new.tags else new.languages end)
                    with ordinality t(part,n)
            ) x where label<>'' group by label
        ) normalized;
        if cardinality(labels)>30 or exists (
            select from unnest(labels) l where length(l)>60 or strpos(l,',')>0
        ) then raise exception 'Use up to 30 names per field, each up to 60 characters.' using errcode='22023'; end if;
        if field_no=1 then new.tags:=labels; else new.languages:=labels; end if;
    end loop;
    return new;
end;
$$;
revoke all on function practice_private.normalize_labels() from public,anon,authenticated;
create trigger normalize_labels before insert or update of tags,languages on public.library_entries
    for each row execute function practice_private.normalize_labels();
update public.library_entries set languages=coalesce(string_to_array(language,','),'{}');
grant update(tags,languages) on public.library_entries to authenticated;

-- Keep the old projection for open tabs while exposing the array to new clients.
create or replace view public.practice_library with (security_invoker=true) as
select e.user_id, e.id, e.created_at, e.source_url as url, e.title, e.heading,
       e.tags, e.personal_difficulty, e.confidence, nullif(array_to_string(e.languages, ', '),'') as language,
       f.practice_day, f.logged_at, s.due_day, e.archived, s.stage, s.paused,
       coalesce(s.version,e.archive_version) as version, p.gaps, c.topics, c.platform_difficulty, e.languages
from public.library_entries e
left join public.practice_events f on f.user_id=e.user_id and f.entry_id=e.id and f.kind='first_solve'
left join public.revision_schedules s on s.user_id=e.user_id and s.entry_id=e.id
left join public.revision_plans p on p.name=s.plan_name and p.version=s.plan_version
left join public.problem_catalog c on c.problem_key=practice_private.problem_key(e.source_url);
alter table public.library_entries drop column language;

-- Removing the library item drops its schedule and list memberships. Detached
-- attempts and request IDs still belong to the account, including on account deletion.
alter table public.practice_events
    drop constraint practice_events_user_id_entry_id_fkey,
    alter column entry_id drop not null,
    add foreign key(user_id) references auth.users(id) on delete cascade,
    add foreign key(user_id,entry_id) references public.library_entries(user_id,id) on delete set null (entry_id);
alter table practice_private.save_requests
    drop constraint save_requests_user_id_entry_id_fkey,
    alter column entry_id drop not null,
    add foreign key(user_id) references auth.users(id) on delete cascade,
    add foreign key(user_id,entry_id) references public.library_entries(user_id,id) on delete set null (entry_id);

grant delete on public.problem_lists to authenticated;
create policy "Delete my lists" on public.problem_lists for delete to authenticated using(user_id=(select auth.uid()));

create function practice_private.delete_problem(p_owner uuid, p_entry uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare
    actor uuid:=auth.uid();
    catalog_id uuid;
begin
    if actor is null or p_owner is distinct from actor then raise insufficient_privilege; end if;
    perform 1 from public.account_settings where user_id=actor for update;
    select problem_id into catalog_id from public.library_entries where id=p_entry and user_id=actor for update;
    if not found then raise exception 'Problem unavailable.' using errcode='22023'; end if;
    update public.problem_lists l set published=false,published_at=null,updated_at=now()
    where l.user_id=actor and l.published
      and exists(select from practice_private.list_items i where i.list_id=l.id and i.entry_id=p_entry)
      and not exists(select from practice_private.list_items i where i.list_id=l.id and i.entry_id<>p_entry);
    delete from public.library_entries where id=p_entry and user_id=actor;
    delete from practice_private.problems where id=catalog_id
        and not exists(select from public.library_entries where problem_id=catalog_id)
        and not exists(select from practice_private.scores where problem_id=catalog_id);
    return p_entry;
end;
$$;
create function public.delete_problem(p_owner uuid,p_entry uuid) returns uuid
language sql security invoker set search_path='' as $$
    select practice_private.delete_problem(p_owner,p_entry);
$$;
revoke all on function public.delete_problem(uuid,uuid),practice_private.delete_problem(uuid,uuid) from public,anon,authenticated;
grant execute on function public.delete_problem(uuid,uuid),practice_private.delete_problem(uuid,uuid) to authenticated;

-- Preserve the existing save contract, idempotency and legacy single-language input.
create or replace function practice_private.save_practice(p_account_id uuid, p_request_id uuid, p_input jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
    previous_awards text[];
    owner_id uuid := auth.uid();
    zone text;
    joined_at timestamptz;
    today date;
    day_chosen date;
    prior practice_private.save_requests%rowtype;
    fingerprint bytea;
    intent text := p_input->>'action';
    item jsonb := p_input->'draft';
    link text := item->>'url';
    catalog_key text;
    catalog_id uuid;
    saved_id uuid;
    tag_list text[];
    result text := 'existing';
    saved_row jsonb;
begin
    if owner_id is null or p_account_id is distinct from owner_id then
        raise exception 'Sign in again before saving.' using errcode = '42501';
    end if;
    if p_request_id is null or jsonb_typeof(p_input) is distinct from 'object'
       or octet_length(p_input::text) > 16384 or intent is null
       or intent not in ('bookmark','solve','convert') then
        raise exception 'Invalid save request.' using errcode = '22023';
    end if;

    -- Serialize only this account's saves, including simultaneous tabs.
    select a.time_zone, u.created_at into zone, joined_at
    from public.account_settings a join auth.users u on u.id = a.user_id
    where a.user_id = owner_id for update of a;
    if not found then
        raise exception 'Save a practice time zone first.' using errcode = '22023';
    end if;

    previous_awards := array(select code from public.badge_awards where user_id=owner_id);

    -- Replays after midnight still resolve to the already committed entry.
    fingerprint := sha256(convert_to(p_input::text, 'UTF8'));
    select * into prior from practice_private.save_requests r
    where r.user_id = owner_id and r.request_id = p_request_id;
    if found then
        if prior.input_hash <> fingerprint then
            raise exception 'Request ID already used for a different save.' using errcode = '22023';
        end if;
        if prior.entry_id is null then
            raise exception 'This problem was deleted. Start a new log to add it again.' using errcode='22023';
        end if;
        saved_id := prior.entry_id;
        result := 'replayed';
    else
        if intent <> 'bookmark' then
            today := (statement_timestamp() at time zone zone)::date;
            if (p_input->>'practiceDay') is null or
               (p_input->>'practiceDay') not in (today::text, (today - 1)::text) then
                raise exception 'Choose today or yesterday in your saved time zone.' using errcode = '22023';
            end if;
            day_chosen := (p_input->>'practiceDay')::date;
            if day_chosen < (joined_at at time zone zone)::date then
                raise exception 'Practice cannot predate signup.' using errcode = '22023';
            end if;
        elsif p_input ? 'practiceDay' then
            raise exception 'A bookmark has no solve date.' using errcode = '22023';
        end if;

        if intent = 'convert' then
            select id into saved_id from public.library_entries
            where user_id = owner_id and id = (p_input->>'entryId')::uuid;
            if not found then
                raise exception 'Bookmark unavailable.' using errcode = '22023';
            end if;
        else
            catalog_key := practice_private.problem_key(link);
            if jsonb_typeof(item->'title') is distinct from 'string'
               or btrim(item->>'title') !~ '[^[:space:]]' or length(item->>'title') > 200
               or length(item->>'heading') > 200 or length(item->>'language') > 60
               or jsonb_typeof(item->'heading') not in ('string','null')
               or jsonb_typeof(item->'language') not in ('string','null')
               or coalesce(item->>'personalDifficulty','') not in ('Unknown','Easy','Medium','Hard')
               or coalesce(item->>'confidence','') not in ('Unrated','Low','Medium','High')
               or jsonb_typeof(item->'languages') not in ('array','null')
               or jsonb_typeof(item->'tags') is distinct from 'array' then
                raise exception 'Check the title, difficulty, confidence and optional details.' using errcode = '22023';
            end if;
            if jsonb_array_length(item->'tags') > 30 or exists (
                select from jsonb_array_elements(item->'tags') t
                where jsonb_typeof(t) <> 'string' or length(btrim(t #>> '{}')) not between 1 and 60
            ) then
                raise exception 'Use up to 30 tags of 1 to 60 characters each.' using errcode = '22023';
            end if;
            if jsonb_typeof(item->'languages')='array' and exists (
                select from jsonb_array_elements(item->'languages') l where jsonb_typeof(l)<>'string'
            ) then raise exception 'Use text for programming languages.' using errcode='22023'; end if;
            tag_list := array(select jsonb_array_elements_text(item->'tags'));

            insert into practice_private.problems(problem_key) values (catalog_key)
                on conflict (problem_key) do nothing;
            select id into strict catalog_id from practice_private.problems where problem_key = catalog_key;

            insert into public.library_entries(user_id, problem_id, source_url, title, heading,
                                               tags, personal_difficulty, confidence, languages)
            values (owner_id, catalog_id, link, btrim(item->>'title'), nullif(btrim(item->>'heading'), ''),
                    tag_list, item->>'personalDifficulty', item->>'confidence', case when jsonb_typeof(item->'languages')='array'
                        then array(select jsonb_array_elements_text(item->'languages'))
                        else coalesce(string_to_array(item->>'language',','),'{}') end)
            on conflict (user_id, problem_id) do nothing returning id into saved_id;
            if found then
                result := 'bookmarked';
            else
                select id into strict saved_id from public.library_entries
                where user_id = owner_id and problem_id = catalog_id;
            end if;
        end if;

        if intent <> 'bookmark' then
            insert into public.practice_events(user_id, entry_id, kind, outcome, practice_day, time_zone)
            values (owner_id, saved_id, 'first_solve', 'solved', day_chosen, zone)
            on conflict (entry_id) where kind = 'first_solve' do nothing;
            if found then
                insert into public.revision_schedules(user_id, entry_id, plan_name, plan_version, due_day)
                values (owner_id, saved_id, 'default', 1, day_chosen +
                    (select gaps[1] from public.revision_plans where name = 'default' and version = 1));
                result := 'solved';
            end if;
        end if;
        insert into practice_private.save_requests(user_id, request_id, input_hash, entry_id)
        values (owner_id, p_request_id, fingerprint, saved_id);
    end if;

    select to_jsonb(l) into strict saved_row from public.practice_library l
    where l.user_id = owner_id and l.id = saved_id;
    return jsonb_build_object('requestId', p_request_id, 'result', result, 'entry', saved_row,
        'unlocked', array(select code from public.badge_awards where user_id=owner_id and code <> all(previous_awards)));
end;
$$;

-- Return just the affected library rows and awards in the same request.
create function public.review_result(p_owner uuid,p_action text,p_targets jsonb,
    p_date date default null,p_stage int default null,p_gaps int[] default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
    previous_awards text[];
begin
    previous_awards:=array(select code from public.badge_awards where user_id=p_owner);
    perform public.change_reviews(p_owner,p_action,p_targets,p_date,p_stage,p_gaps);
    return jsonb_build_object(
        'entries',(select jsonb_agg(l) from public.practice_library l
            where l.user_id=p_owner and l.id in (select (t->>'id')::uuid from jsonb_array_elements(p_targets) t)),
        'unlocked',array(select code from public.badge_awards where user_id=p_owner and code<>all(previous_awards)));
end;
$$;
revoke all on function public.review_result(uuid,text,jsonb,date,int,int[]) from public,anon,authenticated;
grant execute on function public.review_result(uuid,text,jsonb,date,int,int[]) to authenticated;
