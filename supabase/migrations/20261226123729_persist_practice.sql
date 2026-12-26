-- Only the private writer can change the catalog, histories and schedules.
create schema practice_private;
revoke all on schema practice_private from public, anon, authenticated;
grant usage on schema practice_private to authenticated;

create table practice_private.problems (
    id uuid primary key default gen_random_uuid(),
    problem_key text not null unique,
    platform_difficulty text,
    topics text[],
    field_sources jsonb not null default '{}',
    last_fetched_at timestamptz
);

create table public.library_entries (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    problem_id uuid not null references practice_private.problems(id),
    source_url text not null check (length(source_url) between 1 and 2048),
    title text not null check (length(btrim(title)) between 1 and 200),
    heading text check (length(heading) <= 200),
    tags text[] not null default '{}' check (cardinality(tags) <= 30),
    personal_difficulty text not null check (personal_difficulty in ('Unknown','Easy','Medium','Hard')),
    confidence text not null check (confidence in ('Unrated','Low','Medium','High')),
    language text check (length(language) <= 60),
    created_at timestamptz not null default now(),
    unique (user_id, problem_id),
    unique (user_id, id)
);
create index entries_by_problem on public.library_entries(problem_id);
create index entries_by_owner_date on public.library_entries(user_id, created_at, id);

create table public.practice_events (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null,
    entry_id uuid not null,
    kind text not null check (kind in ('first_solve','review')),
    outcome text not null check (outcome in ('solved','need_help')),
    practice_day date not null,
    time_zone text not null,
    logged_at timestamptz not null default now(),
    original_due_day date,
    foreign key (user_id, entry_id) references public.library_entries(user_id, id) on delete cascade,
    check (kind <> 'first_solve' or (outcome = 'solved' and original_due_day is null))
);
create unique index one_first_solve on public.practice_events(entry_id) where kind = 'first_solve';
create index events_by_owner_entry on public.practice_events(user_id, entry_id, practice_day);

-- Each row is an immutable version of a plan. Stage zero is the first gap.
create table public.revision_plans (
    name text not null,
    version integer not null check (version > 0),
    gaps integer[] not null check (
        array_ndims(gaps) = 1 and array_lower(gaps, 1) = 1 and cardinality(gaps) > 0
        and array_position(gaps, null) is null and 0 < all(gaps)
    ),
    primary key (name, version)
);
insert into public.revision_plans values ('default', 1, '{1,3,7,14}');

create table public.revision_schedules (
    entry_id uuid primary key,
    user_id uuid not null,
    plan_name text not null,
    plan_version integer not null,
    stage integer not null default 0 check (stage >= 0),
    due_day date not null,
    paused boolean not null default false,
    version integer not null default 1 check (version > 0),
    foreign key (user_id, entry_id) references public.library_entries(user_id, id) on delete cascade,
    foreign key (plan_name, plan_version) references public.revision_plans(name, version)
);
create index schedules_by_owner_entry on public.revision_schedules(user_id, entry_id);
create index schedules_due on public.revision_schedules(user_id, due_day) where not paused;
create index schedules_by_plan on public.revision_schedules(plan_name, plan_version);

-- Remember even a no-op request, without copying private URLs or notes.
create table practice_private.save_requests (
    user_id uuid not null,
    request_id uuid not null,
    input_hash bytea not null,
    entry_id uuid not null,
    primary key (user_id, request_id),
    foreign key (user_id, entry_id) references public.library_entries(user_id, id) on delete cascade
);
create index requests_by_entry on practice_private.save_requests(user_id, entry_id);

alter table practice_private.problems enable row level security;
alter table practice_private.save_requests enable row level security;
alter table public.library_entries enable row level security;
alter table public.practice_events enable row level security;
alter table public.revision_plans enable row level security;
alter table public.revision_schedules enable row level security;

revoke all on practice_private.problems, practice_private.save_requests,
    public.library_entries, public.practice_events, public.revision_plans, public.revision_schedules
    from public, anon, authenticated;
grant select on public.library_entries, public.practice_events, public.revision_plans,
    public.revision_schedules to authenticated;

create policy "Read my library" on public.library_entries for select to authenticated
    using (user_id = (select auth.uid()));
create policy "Read my history" on public.practice_events for select to authenticated
    using (user_id = (select auth.uid()));
create policy "Read my schedule" on public.revision_schedules for select to authenticated
    using (user_id = (select auth.uid()));
create policy "Read shared revision plans" on public.revision_plans for select to authenticated
    using (true);

-- Both the initial load and save response use this projection. A bookmark
-- has no first solve and no schedule. Never join reviews into the library.
create view public.practice_library with (security_invoker = true) as
select e.user_id, e.id, e.created_at, e.source_url as url, e.title, e.heading,
       e.tags, e.personal_difficulty, e.confidence, e.language,
       f.practice_day, f.logged_at, s.due_day
from public.library_entries e
left join public.practice_events f
    on (f.user_id, f.entry_id) = (e.user_id, e.id) and f.kind = 'first_solve'
left join public.revision_schedules s
    on (s.user_id, s.entry_id) = (e.user_id, e.id);
revoke all on public.practice_library from public, anon, authenticated;
grant select on public.practice_library to authenticated;

-- Never fetch a submitted link. Only collapse known platform paths.
-- Unrecognized links keep their query string and fragment in the private entry.
create function practice_private.problem_key(link text) returns text
language plpgsql immutable set search_path = '' as $$
declare
    parts text[];
    host text;
    route text;
    code text[];
begin
    if link is null or length(link) > 2048 or link ~ '[[:space:][:cntrl:]\\]' then
        raise exception 'Use a valid HTTP or HTTPS problem link.' using errcode = '22023';
    end if;
    parts := regexp_match(link,
        '^https?://([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*)(:([0-9]{1,5}))?([/?#].*)?$','i');
    if parts is null or length(parts[1]) > 253 or parts[6]::int > 65535 then
        raise exception 'Use a valid HTTP or HTTPS problem link.' using errcode = '22023';
    end if;
    host := regexp_replace(lower(parts[1]), '^www\.', '');
    if host ~ '(^|\.)[0-9]+$' then
        if host !~ '^[0-9]{1,3}(\.[0-9]{1,3}){3}$' or
           255 < any(string_to_array(host, '.')::int[]) then
            raise exception 'Use a valid problem hostname.' using errcode = '22023';
        end if;
    end if;
    route := split_part(split_part(parts[7], '?', 1), '#', 1);
    if parts[5] is null and host = 'leetcode.com' then
        code := regexp_match(route, '^/problems/([a-zA-Z0-9-]+)(/description)?/?$');
        if code is not null then return 'leetcode:' || lower(code[1]); end if;
    elsif parts[5] is null and host = 'codeforces.com' then
        code := coalesce(regexp_match(route, '^/problemset/problem/([0-9]+)/([a-zA-Z][0-9]*)/?$'),
                         regexp_match(route, '^/contest/([0-9]+)/problem/([a-zA-Z][0-9]*)/?$'));
        if code is not null then return 'codeforces:' || code[1] || '/' || upper(code[2]); end if;
    end if;
    return 'url:' || encode(sha256(convert_to(link, 'UTF8')), 'hex');
end;
$$;
revoke all on function practice_private.problem_key(text) from public, anon, authenticated;

-- The exposed function uses the caller's permissions. This small, private
-- write boundary needs auth.users.created_at and exclusive write access.
create function practice_private.save_practice(p_account_id uuid, p_request_id uuid, p_input jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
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

    -- Replays after midnight still resolve to the already committed entry.
    fingerprint := sha256(convert_to(p_input::text, 'UTF8'));
    select * into prior from practice_private.save_requests r
    where r.user_id = owner_id and r.request_id = p_request_id;
    if found then
        if prior.input_hash <> fingerprint then
            raise exception 'Request ID already used for a different save.' using errcode = '22023';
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
               or jsonb_typeof(item->'tags') is distinct from 'array' then
                raise exception 'Check the title, difficulty, confidence and optional details.' using errcode = '22023';
            end if;
            if jsonb_array_length(item->'tags') > 30 or exists (
                select from jsonb_array_elements(item->'tags') t
                where jsonb_typeof(t) <> 'string' or length(btrim(t #>> '{}')) not between 1 and 60
            ) then
                raise exception 'Use up to 30 tags of 1 to 60 characters each.' using errcode = '22023';
            end if;
            tag_list := array(select jsonb_array_elements_text(item->'tags'));

            insert into practice_private.problems(problem_key) values (catalog_key)
                on conflict (problem_key) do nothing;
            select id into strict catalog_id from practice_private.problems where problem_key = catalog_key;

            insert into public.library_entries(user_id, problem_id, source_url, title, heading,
                                               tags, personal_difficulty, confidence, language)
            values (owner_id, catalog_id, link, btrim(item->>'title'), nullif(btrim(item->>'heading'), ''),
                    tag_list, item->>'personalDifficulty', item->>'confidence', nullif(btrim(item->>'language'), ''))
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
    return jsonb_build_object('requestId', p_request_id, 'result', result, 'entry', saved_row);
end;
$$;
revoke all on function practice_private.save_practice(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function practice_private.save_practice(uuid, uuid, jsonb) to authenticated;

create function public.save_practice(p_account_id uuid, p_request_id uuid, p_input jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
    select practice_private.save_practice(p_account_id, p_request_id, p_input);
$$;
revoke all on function public.save_practice(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.save_practice(uuid, uuid, jsonb) to authenticated;
