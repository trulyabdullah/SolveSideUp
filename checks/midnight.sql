-- Always run the complete transaction on a development database.
begin;
do $$
declare actor uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid(); sid uuid:=gen_random_uuid(); second_session uuid:=gen_random_uuid();
begin
 insert into auth.users(id,created_at) values(actor,now()-interval '2 days'),(other_id,now());
 insert into auth.sessions(id,user_id,created_at) values(sid,actor,now()-interval '1 hour'),(second_session,actor,now()-interval '5 minutes');
 perform set_config('request.jwt.claims',jsonb_build_object('session_id',sid,'sub',actor)::text,true);
 perform set_config('test.other',other_id::text,true);
 perform set_config('test.session2',second_session::text,true);
 perform set_config('test.actor',actor::text,true);
end;
$$;
set local role authenticated;
do $$
declare actor uuid:=auth.uid(); handle_name text:='demo_'||left(actor::text,8); link text; r jsonb; target uuid;
begin
 perform public.finish_setup(actor,'UTC',handle_name,'Demo');
 if not public.handle_available(handle_name) or public.handle_available('2bad') then raise exception 'Username rule';end if;
 foreach link in array array['https://leetcode.com/problems/two-sum/','https://codeforces.com/contest/4/problem/A','https://codechef.com/problems/FLOW001'] loop
  r:=public.save_practice(actor,gen_random_uuid(),jsonb_build_object('action','solve','practiceDay',(now() at time zone 'UTC')::date,'draft',jsonb_build_object('url',link,'title','Test','tags',array['hidden'],'personalDifficulty','Easy','confidence','Low')));
 end loop;
 if (select count(*) from public.badge_awards where code in ('first','platforms3') and not visible)<>2 then raise exception 'Awards failed';end if;
 update public.profiles set discoverable=true, ranked=true where user_id=actor;
 r:=public.community('profile',handle_name);
 if r is null or r ?| array['solved','activity_days','followers'] then raise exception 'Privacy defaults';end if;
 update public.profiles set share_stats=true,share_calendar=true,share_network=true where user_id=actor;
 r:=public.community('profile',handle_name);
 if r->>'solved' is distinct from '3' or r->>'streak' is distinct from '1' or r->>'followers' is distinct from '0' or r->'activity_days' is null then raise exception 'Public stats failed';end if;
 if not exists(select from jsonb_array_elements(public.community('comparison')) v where v->>'solved'='3' and v->>'mine'='true') then raise exception 'Comparison failed';end if;
 perform public.account_removal('begin');
 if public.account_removal('delete','DELETE') then raise exception 'Same session accepted'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('session_id',current_setting('test.session2'),'sub',actor)::text,true);
 if public.account_removal('delete','DELETE') then raise exception 'Pre-existing session accepted';end if;
 target:=current_setting('test.other')::uuid;
 perform set_config('request.jwt.claims',jsonb_build_object('session_id',current_setting('test.session2'),'sub',target)::text,true);
 if public.handle_available(handle_name) then raise exception 'Duplicate name'; end if;
 begin
  perform public.account_removal('delete','DELETE'); raise exception 'Wrong account';
 exception when insufficient_privilege then null;end;
end;
$$;
reset role;
do $$
declare sid uuid:=gen_random_uuid();actor uuid:=current_setting('test.actor')::uuid;
begin
 insert into auth.sessions(id,user_id,created_at) values(sid,actor,clock_timestamp());
 perform set_config('request.jwt.claims',jsonb_build_object('session_id',sid,'sub',actor)::text,true);
end;
$$;
set local role authenticated;
do $$
begin
 if not public.account_removal('check') or public.account_removal('delete','WRONG') then raise exception 'Confirmation guard';end if;
 if not public.account_removal('delete','DELETE') then raise exception 'Removal failed';end if;
end;
$$;
reset role;
do $$
declare actor uuid:=current_setting('test.actor')::uuid;
begin
 if exists(select from auth.users where id=actor) or exists(select from public.library_entries where user_id=actor) or exists(select from public.badge_awards where user_id=actor)
 or not exists(select from auth.users where id=current_setting('test.other')::uuid) then raise exception 'Unexpected cleanup';end if;
end;
$$;
select 'Onboarding, privacy, scores, badges and same-owner reauthentication passed' as result;
rollback;
