-- A URL correction must update the canonical problem and the private fields
-- in one transaction, without replacing the entry referenced by practice events.
create function practice_private.edit_problem(p_owner uuid, p_entry uuid, p_before jsonb, p_details jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
    old_entry public.library_entries;
    canonical text;
    target uuid;
    result jsonb;
begin
    if auth.uid() is null or auth.uid() is distinct from p_owner then
        raise exception 'Account changed.' using errcode='42501';
    end if;
    select * into old_entry from public.library_entries
        where user_id=p_owner and id=p_entry for update;
    if not found or p_before is distinct from jsonb_build_object(
        'url',old_entry.source_url,'title',old_entry.title,'heading',coalesce(old_entry.heading,''),
        'personalDifficulty',old_entry.personal_difficulty,'confidence',old_entry.confidence,
        'tags',old_entry.tags,'languages',old_entry.languages) then
        raise exception 'This problem changed in another tab. Reload before editing.' using errcode='P0001';
    end if;
    if octet_length(p_details::text)>16384 or jsonb_typeof(p_details->'title') is distinct from 'string'
       or btrim(p_details->>'title') !~ '[^[:space:]]' or length(p_details->>'title')>200
       or length(p_details->>'heading')>200 or jsonb_typeof(p_details->'heading') not in ('string','null')
       or coalesce(p_details->>'personalDifficulty','') not in ('Unknown','Easy','Medium','Hard')
       or coalesce(p_details->>'confidence','') not in ('Unrated','Low','Medium','High')
       or jsonb_typeof(p_details->'tags') is distinct from 'array'
       or jsonb_typeof(p_details->'languages') is distinct from 'array' then
        raise exception 'Check the problem title, ratings and labels.' using errcode='22023';
    end if;
    if exists(select from jsonb_array_elements((p_details->'languages')||(p_details->'tags')) x
        where jsonb_typeof(x)<>'string') then
        raise exception 'Use text for languages and tags.' using errcode='22023';
    end if;
    canonical:=practice_private.problem_key(p_details->>'url');
    insert into practice_private.problems(problem_key) values(canonical) on conflict(problem_key) do nothing;
    select id into strict target from practice_private.problems where problem_key=canonical;
    update public.library_entries set problem_id=target,source_url=p_details->>'url',
        title=btrim(p_details->>'title'), heading=nullif(btrim(p_details->>'heading'),''),
        personal_difficulty=p_details->>'personalDifficulty', confidence=p_details->>'confidence',
        tags=array(select jsonb_array_elements_text(p_details->'tags')),
        languages=array(select jsonb_array_elements_text(p_details->'languages'))
        where id=p_entry and user_id=p_owner;
    select to_jsonb(v) into strict result from public.practice_library v where user_id=p_owner and id=p_entry;
    return result;
exception when unique_violation then
    raise exception 'That link is already in your library.' using errcode='22023';
end;
$$;

create function public.edit_problem(p_owner uuid,p_entry uuid,p_before jsonb,p_details jsonb)
returns jsonb language sql security invoker set search_path='' as $$
    select practice_private.edit_problem(p_owner,p_entry,p_before,p_details);
$$;
revoke all on function public.edit_problem(uuid,uuid,jsonb,jsonb),practice_private.edit_problem(uuid,uuid,jsonb,jsonb) from public,anon;
grant execute on function public.edit_problem(uuid,uuid,jsonb,jsonb),practice_private.edit_problem(uuid,uuid,jsonb,jsonb) to authenticated;
