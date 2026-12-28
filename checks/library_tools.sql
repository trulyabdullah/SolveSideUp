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
    list_id uuid;
begin
    perform set_config('request.jwt.claim.sub',a::text,true);
    insert into public.profiles(user_id,handle) values(a,'qa_'||left(a::text,8));
    insert into public.account_settings(user_id,time_zone) values(a,'UTC');
    response:=public.save_practice(a,req,input);
    entry:=(response#>>'{entry,id}')::uuid;
    if response#>'{entry,tags}' is distinct from '["graph","dp"]'::jsonb
        or response#>'{entry,languages}' is distinct from '["java","c++"]'::jsonb
        or not (response->'unlocked' @> '["first"]'::jsonb) then raise exception 'Normalization or first badge failed'; end if;
    if public.save_practice(a,req,input)->'unlocked' is distinct from '[]'::jsonb then raise exception 'Repeated award'; end if;
    update public.library_entries set tags=array['',null,'  ',' Sort ','Sort'],languages=array['Go','go'] where id=entry;
    if not exists(select from public.practice_library where id=entry and tags=array['sort'] and languages=array['go'])
        then raise exception 'Editing failed'; end if;
    response:=public.review_result(a,'solved',jsonb_build_array(jsonb_build_object('id',entry,'version',1)));
    if (response#>>'{entries,0,version}')::int is distinct from 2 or not (response->'unlocked' @> '["recall"]'::jsonb)
        then raise exception 'Review failed'; end if;
    list_id:=public.edit_community(a,'save_list',jsonb_build_object('title','Sample','published',true,
        'items',jsonb_build_array(jsonb_build_object('id',entry,'title','Item'))));
    perform set_config('request.jwt.claim.sub',b::text,true);
    delete from public.problem_lists where id=list_id;
    if found then raise exception 'Cross-account list deletion'; end if;
    update public.library_entries set languages=array['rust'] where id=entry;
    if found then raise exception 'Cross-account edit'; end if;
    begin
        perform public.delete_problem(b,entry);
        raise exception 'Cross-account problem deletion';
    exception when invalid_parameter_value then null; end;
    perform set_config('request.jwt.claim.sub',a::text,true);
    perform public.delete_problem(a,entry);
    if exists(select from public.library_entries where id=entry)
        or exists(select from public.revision_schedules where entry_id=entry)
        or (select count(*) from public.practice_events where user_id=a and entry_id is null)<>2
        or not exists(select from public.problem_lists where id=list_id and not published)
        then raise exception 'Removal did not preserve history or clean up'; end if;
    delete from public.problem_lists where id=list_id;
    if not found then raise exception 'Owner could not delete list'; end if;
    begin
        perform public.save_practice(a,req,input);
        raise exception 'Stale retry revived deleted problem';
    exception when invalid_parameter_value then null; end;
    response:=public.save_practice(a,gen_random_uuid(),input);
    if (response#>>'{entry,id}')::uuid=entry then raise exception 'New save failed'; end if;
end;
$$;
reset role;
do $$
declare a uuid:=current_setting('test.owner')::uuid;
begin
    if (select count(*) from practice_private.scores where user_id=a)<>1 then raise exception 'Duplicate credit'; end if;
    delete from auth.users where id=a;
    if exists(select from public.practice_events where user_id=a) or exists(select from practice_private.save_requests where user_id=a)
        then raise exception 'Orphaned account history'; end if;
end;
$$;
select 'library tools passed' as result;
rollback;
