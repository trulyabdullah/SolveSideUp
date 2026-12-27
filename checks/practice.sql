-- Disposable identities, private records and settings roll back together.
begin;
do $$
declare
    owners uuid[] := array[gen_random_uuid(),gen_random_uuid()];
begin
    insert into auth.users(id, created_at) select id, now()-interval '120 days' from unnest(owners) id;
    perform set_config('test.a', owners[1]::text, true);
    perform set_config('test.b', owners[2]::text, true);
    perform set_config('test.url', 'https://example.org/day4/' || gen_random_uuid(), true);
end;
$$;

set local role authenticated;
do $$
declare
    a uuid := current_setting('test.a')::uuid;
    b uuid := current_setting('test.b')::uuid;
    request_id uuid := gen_random_uuid();
    input jsonb := jsonb_build_object('action','bookmark','draft', jsonb_build_object(
        'url',current_setting('test.url'),'title','Private A','tags',array['test'],
        'personalDifficulty','Easy','confidence','High'));
    solve jsonb;
    response jsonb;
    saved_id uuid;
    bad_link text;
    invalid_day date;
    today date := (now() at time zone 'UTC')::date;
begin
    perform set_config('request.jwt.claim.sub', a::text, true);
    insert into public.profiles(user_id,handle) values (a,'qa_'||left(a::text,8));
    insert into public.account_settings(user_id,time_zone) values (a,'UTC')
        on conflict(user_id) do update set time_zone = 'UTC';
    update public.account_settings set time_zone = 'Asia/Kolkata' where user_id = a;
    if (select time_zone from public.account_settings where user_id=a) is distinct from 'Asia/Kolkata'
        then raise exception 'Owner update failed'; end if;
    update public.account_settings set time_zone = 'UTC' where user_id = a;

    begin
        update public.account_settings set time_zone = 'Invalid/Zone' where user_id=a;
        raise exception 'Invalid zone accepted';
    exception when insufficient_privilege then null;
    end;
    foreach bad_link in array array['file:///tmp', 'javascript:alert(1)', 'https://',
        'https://a:b@example.org', 'https://two words.com', 'https://example.org:99999',
        'https://example.org\anything'] loop
        begin
            perform public.save_practice(a,gen_random_uuid(),jsonb_set(input,'{draft,url}',to_jsonb(bad_link)));
            raise exception 'Accepted invalid URL';
        exception when invalid_parameter_value then null;
        end;
    end loop;
    foreach invalid_day in array array[today+1, today-2] loop
        begin
            perform public.save_practice(a,gen_random_uuid(),input ||
                jsonb_build_object('action','solve','practiceDay',invalid_day));
            raise exception 'Accepted out-of-window day';
        exception when invalid_parameter_value then null;
        end;
    end loop;
    response := public.save_practice(a,request_id,input);
    saved_id := (response#>>'{entry,id}')::uuid;
    if response->>'result' <> 'bookmarked' or response#>>'{entry,due_day}' is not null then
        raise exception 'Unexpected bookmark';
    end if;
    begin
        perform public.save_practice(a,request_id,input || '{"action":"solve"}');
        raise exception 'Accepted changed request';
    exception when invalid_parameter_value then null;
    end;

    solve := jsonb_build_object('action','convert','entryId',saved_id,'practiceDay',today);
    request_id := gen_random_uuid();
    response := public.save_practice(a,request_id,solve);
    if response->>'result' <> 'solved' or response#>>'{entry,id}' is distinct from saved_id::text
        or response#>>'{entry,tags,0}' is distinct from 'test'
        or response#>>'{entry,due_day}' is distinct from (today+1)::text
        then raise exception 'Conversion failed'; end if;
    if public.save_practice(a,request_id,solve)->>'result' <> 'replayed'
        then raise exception 'Missing replay'; end if;
    if public.save_practice(a,gen_random_uuid(),solve)->>'result' <> 'existing'
        then raise exception 'Duplicate solve accepted'; end if;
    if (select count(*) from public.practice_events where entry_id=saved_id) <> 1 or
       (select count(*) from public.revision_schedules where entry_id=saved_id) <> 1
        then raise exception 'Expected one event and schedule'; end if;
    begin
        delete from public.practice_events where entry_id=saved_id;
        raise exception 'Direct history write allowed';
    exception when insufficient_privilege then null;
    end;

    perform set_config('request.jwt.claim.sub', b::text, true);
    insert into public.profiles(user_id,handle) values (b,'qa_'||left(b::text,8));
    insert into public.account_settings(user_id,time_zone) values (b,'UTC')
        on conflict(user_id) do update set time_zone = 'UTC';
    if exists(select from public.account_settings where user_id<>b) or
       exists(select from public.practice_library where user_id<>b) or
       exists(select from public.library_entries where user_id<>b) or
       exists(select from public.practice_events where user_id<>b) or
       exists(select from public.revision_schedules where user_id<>b)
        then raise exception 'Read another owner'; end if;
    update public.account_settings set time_zone='Asia/Kolkata' where user_id=a;
    if found then raise exception 'Changed another owner'; end if;
    begin
        perform public.save_practice(a,request_id,solve);
        raise exception 'Accepted stale identity';
    exception when insufficient_privilege then null;
    end;
    begin
        perform public.save_practice(b,gen_random_uuid(),solve);
        raise exception 'Converted another account entry';
    exception when invalid_parameter_value then null;
    end;
    -- Same URL and even the same request ID belong to independent accounts.
    input := jsonb_set(input,'{draft,title}','"Private B"') ||
        jsonb_build_object('action','solve','practiceDay',today);
    response := public.save_practice(b,request_id,input);
    if response#>>'{entry,id}' = saved_id::text or response#>>'{entry,title}' is distinct from 'Private B'
        then raise exception 'Shared private data'; end if;
    perform set_config('request.jwt.claim.sub', a::text, true);
    if (select time_zone from public.account_settings where user_id=a) is distinct from 'UTC'
        then raise exception 'A changed'; end if;
end;
$$;

set local role anon;
do $$
begin
    perform set_config('request.jwt.claim.sub','',true);
    begin
        perform * from public.account_settings;
        raise exception 'Anonymous read';
    exception when insufficient_privilege then null;
    end;
    begin
        update public.account_settings set time_zone='UTC' where user_id=current_setting('test.a')::uuid;
        raise exception 'Anonymous write';
    exception when insufficient_privilege then null;
    end;
    begin
        perform * from public.practice_library;
        raise exception 'Anonymous library access';
    exception when insufficient_privilege then null;
    end;
    begin
        perform public.save_practice(null,gen_random_uuid(),'{}');
        raise exception 'Anonymous save';
    exception when insufficient_privilege then null;
    end;
end;
$$;

reset role;
do $$
begin
    if (select count(distinct problem_id) from public.library_entries where source_url=current_setting('test.url')) <> 1
       or (select count(*) from public.library_entries where source_url=current_setting('test.url')) <> 2
       or (select count(*) from public.practice_events f join public.library_entries e on e.id=f.entry_id
           where e.source_url=current_setting('test.url')) <> 2
       or (select count(*) from public.revision_schedules s join public.library_entries e on e.id=s.entry_id
           where e.source_url=current_setting('test.url')) <> 2
       then raise exception 'Catalog or history count mismatch'; end if;
    if practice_private.problem_key('https://codeforces.com/problemset/problem/4/A') <>
       practice_private.problem_key('https://codeforces.com/contest/4/problem/A') or
       practice_private.problem_key('https://leetcode.com/problems/two-sum/') <>
       practice_private.problem_key('https://leetcode.com/problems/two-sum/description/?x=y') or
       practice_private.problem_key('https://example.org/?q=1') =
       practice_private.problem_key('https://example.org/?q=2') then raise exception 'URL identity mismatch'; end if;
end;
$$;
select 'Privacy, validation, conversion, replay and two-owner checks passed' as result;
rollback;
