-- Only the two random accounts in this transaction are modified.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
begin
    insert into auth.users(id,created_at) values(a,now()-interval '10 days'),(b,now());
    perform set_config('test.owner',a::text,true);
    perform set_config('test.stranger',b::text,true);
end;
$$;
set local role authenticated;
do $$
declare
    a uuid:=current_setting('test.owner')::uuid;
    b uuid:=current_setting('test.stranger')::uuid;
    input jsonb:=jsonb_build_object('action','solve','practiceDay',(now() at time zone 'UTC')::date-1,
        'draft',jsonb_build_object('url','https://example.org/test/'||gen_random_uuid(),'title','Sample',
        'tags',array['  Graph ','GRAPH','dp'],'languages',array[' JAVA ','java','JAvA','c++'],
        'personalDifficulty','Medium','confidence','High'));
    req uuid:=gen_random_uuid();
    response jsonb;
    entry uuid;
    before_edit jsonb;
    after_edit jsonb;
    updated jsonb;
begin
    perform set_config('request.jwt.claim.sub',a::text,true);
    insert into public.profiles(user_id,handle) values(a,'qa_'||left(a::text,8));
    insert into public.account_settings(user_id,time_zone) values(a,'UTC');
    response:=public.save_practice(a,req,input);
    entry:=(response#>>'{entry,id}')::uuid;

    before_edit:=(input->'draft')||'{"heading":"","tags":["graph","dp"],"languages":["java","c++"]}'::jsonb;
    after_edit:=before_edit||'{"title":"Edited","heading":"Hash map","url":"https://leetcode.com/problems/two-sum/","tags":["Graph","GRAPH"],"languages":["JAVA"],"confidence":"Low","personalDifficulty":"Hard"}'::jsonb;
    perform set_config('request.jwt.claim.sub',b::text,true);
    begin
        perform public.edit_problem(a,entry,before_edit,after_edit);
        raise exception 'Owner spoof succeeded';
    exception when insufficient_privilege then null; end;
    perform set_config('request.jwt.claim.sub',a::text,true);
    perform public.save_practice(a,gen_random_uuid(),jsonb_build_object('action','bookmark','draft',after_edit));
    begin
        perform public.edit_problem(a,entry,before_edit,after_edit);
        raise exception 'Duplicate URL allowed';
    exception when invalid_parameter_value then
        if sqlerrm not like 'That link%' then raise; end if;
    end;
    after_edit:=after_edit||'{"url":"https://leetcode.com/problems/merge-intervals/"}'::jsonb;
    updated:=public.edit_problem(a,entry,before_edit,after_edit);
    if not(updated @> '{"title":"Edited","heading":"Hash map","tags":["graph"],"languages":["java"],"confidence":"Low","personal_difficulty":"Hard"}'::jsonb)
        or updated->>'id' is distinct from entry::text
        or updated->>'due_day' is distinct from response#>>'{entry,due_day}'
        or (select count(*) from public.practice_events where entry_id=entry)<>1 then
        raise exception 'Edits or history failed';
    end if;
    begin
        perform public.edit_problem(a,entry,before_edit,after_edit);
        raise exception 'Stale edit allowed' using errcode='22023';
    exception when sqlstate 'P0001' then
        if sqlerrm not like 'This problem changed%' then raise; end if;
    end;
end;
$$;
rollback;
