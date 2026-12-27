-- Development database only. All entries and schedule changes roll back.
begin;
do $$
declare actor uuid:=gen_random_uuid();
begin
    insert into auth.users(id, created_at) values(actor, now()-interval '120 days');
    perform set_config('request.jwt.claim.sub',actor::text,true);
end;
$$;
set local role authenticated;
do $$
declare
    a uuid := auth.uid();
    payload jsonb;
    e uuid;
    today date := (statement_timestamp() at time zone 'UTC')::date;
    ids jsonb;
    history int;
begin
    insert into public.profiles(user_id,handle) values (a,'qa_'||left(a::text,8));
    insert into public.account_settings(user_id,time_zone) values (a,'UTC')
        on conflict(user_id) do update set time_zone='UTC';
    payload := jsonb_build_object('action','solve','practiceDay',today-1,'draft',jsonb_build_object(
        'url','https://example.org/review/'||gen_random_uuid(),'title','Review','tags','[]'::jsonb,
        'personalDifficulty','Medium','confidence','Low'));
    e := (public.save_practice(a,gen_random_uuid(),payload)#>>'{entry,id}')::uuid;
    ids := jsonb_build_array(jsonb_build_object('id',e,'version',1));
    perform public.change_reviews(a,'need_help',ids);
    if not exists(select from public.practice_library where id=e and stage=0 and due_day=today+1 and version=2)
       then raise exception 'Need help failed'; end if;
    begin
        perform public.change_reviews(a,'solved',ids);
        raise exception 'Stale review accepted' using errcode='22000';
    exception when sqlstate 'P0001' then null;
    end;
    perform public.change_reviews(a,'move',jsonb_set(ids,'{0,version}','2'),today);
    perform public.change_reviews(a,'solved',jsonb_set(ids,'{0,version}','3'));
    if not exists(select from public.practice_library where id=e and stage=1 and due_day=today+3)
       then raise exception 'Schedule did not advance'; end if;
    perform public.change_reviews(a,'pause',jsonb_set(ids,'{0,version}','4'));
    if not (select paused from public.practice_library where id=e) then raise exception 'Pause failed'; end if;
    perform public.change_reviews(a,'resume',jsonb_set(ids,'{0,version}','5'),today+2,2);
    perform public.change_reviews(a,'restart',jsonb_set(ids,'{0,version}','6'));
    perform public.change_reviews(a,'plan',jsonb_set(ids,'{0,version}','7'),today,1,array[2,5]);
    perform public.change_reviews(a,'solved',jsonb_set(ids,'{0,version}','8'));
    perform public.change_reviews(a,'archive',jsonb_set(ids,'{0,version}','9'));
    if not (select archived from public.practice_library where id=e) then raise exception 'Archive failed'; end if;
    if (public.save_practice(a,gen_random_uuid(),payload)#>>'{entry,id}')::uuid is distinct from e
       then raise exception 'Re-adding created a new entry'; end if;
    perform public.change_reviews(a,'restore',jsonb_set(ids,'{0,version}','10'));
    if not exists(select from public.practice_library where id=e and version=11 and stage=1 and due_day=today+5 and not archived)
       then raise exception 'Plan or restore failed'; end if;
    select count(*) into history from public.practice_events where entry_id=e;
    if history<>4 then raise exception 'Reminder changes earned credit'; end if;
end;
$$;
reset role;
do $$
begin
    if (select count(*) from practice_private.scores where user_id=auth.uid())<>1
        or not exists(select from practice_private.scores where user_id=auth.uid() and practice_day=(now() at time zone 'UTC')::date-1 and rule_version=1)
        then raise exception 'A review or archive changed first-solve credit'; end if;
end;
$$;
select 'Review receipts, stale tabs, pause, restore, custom plan, scoring and history passed' as result;
rollback;
