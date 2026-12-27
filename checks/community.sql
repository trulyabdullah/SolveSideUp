-- Disposable owner, follower, and signed-out cases. Roll back everything.
begin;
do $$
declare ids uuid[]:=array[gen_random_uuid(),gen_random_uuid()];
begin
 insert into auth.users(id, created_at) select id, now()-interval '120 days' from unnest(ids) id;
 perform set_config('test.a',ids[1]::text,true);
 perform set_config('test.b',ids[2]::text,true);
end; $$;
set local role authenticated;
do $$
declare
 a uuid:=current_setting('test.a')::uuid; b uuid:=current_setting('test.b')::uuid;
 actor uuid; item uuid; key uuid; url text; input jsonb; posted jsonb;
begin
 foreach actor in array array[a,b] loop
    perform set_config('request.jwt.claim.sub',actor::text,true);
    insert into public.account_settings(user_id,time_zone) values(actor,'UTC')
       on conflict(user_id) do update set time_zone='UTC';
    insert into public.profiles(user_id,handle,discoverable,activity,ranked)
       values(actor,case when actor=a then 'demo_a' else 'demo_b' end,true,true,true)
       on conflict(user_id) do update set handle=excluded.handle,discoverable=true,activity=true,ranked=true;
    begin
        update public.profiles set links=array_fill('https://example.com'::text,array[4]) where user_id=actor;
        raise exception 'Fourth link accepted';
    exception when check_violation then null; end;
    foreach url in array array['course-schedule','merge-intervals','two-sum'] loop
       input:=jsonb_build_object('action','solve','practiceDay',(now() at time zone 'UTC')::date,
        'draft',jsonb_build_object('url','https://leetcode.com/problems/'||url||'/','title','Private title',
        'tags',array['private-marker'],'personalDifficulty','Hard','confidence','Low'));
       item:=(public.save_practice(actor,gen_random_uuid(),input)#>>'{entry,id}')::uuid;
       perform public.save_practice(actor,gen_random_uuid(),input);
    end loop;
    if actor=a then
        update public.library_entries set personal_difficulty='Easy',confidence='High' where id=item;
        if not found then raise exception 'Cannot edit own ratings'; end if;
        perform set_config('test.item',item::text,true);
        begin
            update public.library_entries set title='forbidden' where id=item;
            raise exception 'Unexpected title grant';
        exception when insufficient_privilege then null; end;
        posted:=jsonb_build_object('title','Practice list','description','Shared','published',true,
        'items',jsonb_build_array(jsonb_build_object('id',item,'title','Public title')));
        key:=public.edit_community(a,'save_list',posted);
        perform set_config('test.list',key::text,true);
        begin
            perform public.edit_community(a,'follow','{"handle":"demo_a"}');
            raise exception 'Followed own account';
        exception when invalid_parameter_value then null; end;
    else
        update public.library_entries set confidence='Low' where id=current_setting('test.item')::uuid;
        if found then raise exception 'Updated another account'; end if;
        perform public.edit_community(b,'follow','{"handle":"demo_a"}');
        perform public.edit_community(b,'follow','{"handle":"demo_a"}');
        if (select count(*) from public.follows where following=a)<>1 then raise exception 'Duplicate follow'; end if;
        if jsonb_array_length(public.community('feed'))<4 or public.community('feed')::text like '%private-marker%' then
            raise exception 'Missing feed or privacy issue'; end if;
        if jsonb_array_length(public.community('feed','',4))<>0 then raise exception 'Feed offset ignored'; end if;
        if jsonb_array_length(public.community('comparison'))<>2 then raise exception 'Score comparison missing'; end if;
        begin
            perform public.edit_community(b,'save_list',posted||jsonb_build_object('id',key));
            raise exception 'Another account edited a list';
        exception when insufficient_privilege then null; end;
    end if;
 end loop;
end; $$;
set local role anon;
do $$
declare
 result jsonb;
begin
 perform set_config('request.jwt.claim.sub','',true);
 result:=public.community('list',current_setting('test.list'));
 if result#>>'{items,0,title}' is distinct from 'Public title'
    or result::text ~ 'private-marker|Private title|entry_id|confidence|user_id' then raise exception 'Public list error'; end if;
 result:=public.community('weekly');
 if result#>>'{0,points}' is distinct from '5' or result#>>'{0,rank}' is distinct from '1'
    or result#>>'{1,rank}' is distinct from '1' or result#>>'{0,handle}' is distinct from 'demo_a' then
    raise exception 'Tie mismatch'; end if;
 if public.community('profile','demo_a') is null then raise exception 'Missing public profile'; end if;
end; $$;
reset role;
do $$
declare
 a uuid:=current_setting('test.a')::uuid;
 e uuid:=(select entry_id from public.practice_events where user_id=a limit 1);
begin
 for n in 1..9 loop
    insert into public.practice_events(user_id,entry_id,kind,outcome,practice_day,time_zone)
    values(a,e,'review','need_help',(now() at time zone 'UTC')::date-n,'UTC');
 end loop;
 perform practice_private.apply_awards(a);
 perform practice_private.apply_awards(a);
 if (select count(*) from public.badge_awards where user_id=a and code='streak10')<>1 then raise exception 'Missing streak award'; end if;
end; $$;
set local role authenticated;
do $$
declare a uuid:=current_setting('test.a')::uuid; b uuid:=current_setting('test.b')::uuid;
begin
 perform set_config('request.jwt.claim.sub',a::text,true);
 update public.badge_awards set visible=true where user_id=a and code='streak10';
 if public.community('profile','demo_a')#>>'{badges,0}' is distinct from '10-day streak' then raise exception 'Badge hidden'; end if;
 perform public.edit_community(a,'save_list',(public.community('own_lists')->0)||'{"published":false}');
 update public.profiles set discoverable=false,ranked=false,activity=false where user_id=a;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if public.community('feed')::text like '%demo_a%' then raise exception 'Feed still published'; end if;
 if public.community('comparison')::text like '%demo_a%' or public.community('discover','demo_a')::text like '%demo_a%'
    then raise exception 'Hidden profile is still discoverable'; end if;
 perform public.edit_community(b,'unfollow','{"handle":"demo_a"}');
 if exists(select from public.follows where following=a) then raise exception 'Unfollow failed'; end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 if (select count(*) from public.practice_library)<>3 then raise exception 'Private entries lost'; end if;
end; $$;
set local role anon;
do $$
begin
 perform set_config('request.jwt.claim.sub','',true);
 if public.community('list',current_setting('test.list')) is not null or
    public.community('profile','demo_a') is not null or public.community('weekly')::text like '%demo_a%'
 then raise exception 'Private objects visible'; end if;
end; $$;
select 'List, privacy, follow, tied ranks, awards and opt-out passed' as result;
rollback;
