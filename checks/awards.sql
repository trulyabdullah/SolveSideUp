-- Self-contained backfill and replay, including three reviews on day ten.
begin;
do $$
declare
    actor uuid:=gen_random_uuid();
    day_one date:=(now() at time zone 'UTC')::date-105;
    entry uuid;
    link text;
    payload jsonb;
begin
    insert into auth.users(id, created_at) values(actor,now()-interval '120 days');
    insert into public.account_settings(user_id,time_zone) values(actor,'UTC');
    perform set_config('request.jwt.claim.sub',actor::text,true);
    for i in 1..50 loop
        link := 'https://example.org/'||actor||'/'||i;
        payload:=jsonb_build_object('action','solve','practiceDay',day_one+105,'draft',
          jsonb_build_object('url',link,'title','Test','tags',array['Private tag'],
          'personalDifficulty','Easy','confidence','Low'));
        entry:=(public.save_practice(actor,gen_random_uuid(),payload)#>>'{entry,id}')::uuid;
        insert into public.problem_catalog(problem_key,title,topics,source)
            values(practice_private.problem_key(link),'Test',array['Topic '||least(20,i)],'fixture');
    end loop;
    for i in 0..8 loop
        insert into public.practice_events(user_id,entry_id,kind,outcome,practice_day,time_zone)
        values(actor,entry,'review','need_help',day_one+i,'UTC');
    end loop;
    if exists(select from public.badge_awards where user_id=actor and code='streak10')
       then raise exception 'Early award'; end if;
    for i in 1..3 loop
        insert into public.practice_events(user_id,entry_id,kind,outcome,practice_day,time_zone)
        values(actor,entry,'review','need_help',day_one+9,'UTC');
    end loop;
    for i in 10..99 loop
        insert into public.practice_events(user_id,entry_id,kind,outcome,practice_day,time_zone)
        values(actor,entry,'review','solved',day_one+i,'UTC');
    end loop;
    perform practice_private.apply_awards(actor);
    perform practice_private.apply_awards(actor);
    if (select count(*) from public.badge_awards where user_id=actor and not visible)<>11
       or not exists(select from public.badge_awards where user_id=actor and code='streak10' and earned_on=day_one+9)
       or not exists(select from public.badge_awards where user_id=actor and code='streak100' and earned_on=day_one+99)
       or not exists(select from public.badge_awards where user_id=actor and code='streak30' and earned_on=day_one+29)
       or not exists(select from public.badge_awards where user_id=actor and code='review50' and earned_on=day_one+59)
       or (select sum(points) from practice_private.scores where user_id=actor)<>50
       then raise exception 'Award replay or scoring mismatch'; end if;
end;
$$;
select 'Eleven hidden awards including comeback, streak dates and replay passed' as result;
rollback;
