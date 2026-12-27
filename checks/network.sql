-- Exercise both directions without persisting accounts or publishing anyone's profile.
begin;
do $$ declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
begin
 insert into auth.users(id,created_at) values(a,now()),(b,now()),(c,now());
 perform set_config('test.a',a::text,true);
 perform set_config('test.b',b::text,true);
 perform set_config('test.c',c::text,true);
 -- A legacy setup with only a time zone.
 insert into public.account_settings values(a,'UTC');
end; $$;
set local role authenticated;
do $$ declare a uuid:=current_setting('test.a')::uuid; b uuid:=current_setting('test.b')::uuid;
 c uuid:=current_setting('test.c')::uuid; ha text:='qa_'||left(a::text,8); hb text:='qa_'||left(b::text,8); r jsonb;
begin
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform public.finish_setup(a,'UTC',ha,'A');
 update public.profiles set discoverable=true where user_id=a;
 perform set_config('request.jwt.claim.sub',b::text,true);
 begin
  insert into public.account_settings values(b,'UTC'); raise exception 'Skipped handle';
 exception when insufficient_privilege then null; end;
 begin
  perform public.finish_setup(b,'UTC','','B'); raise exception 'Blank handle';
 exception when invalid_parameter_value then null; end;
 begin
  perform public.finish_setup(b,'UTC',ha,'B'); raise exception 'Duplicate handle';
 exception when unique_violation then null; end;
 if exists(select from public.account_settings where user_id=b) then raise exception 'Partial setup';end if;
 perform public.finish_setup(b,'UTC',hb,'Private name');
 perform public.edit_community(b,'follow',jsonb_build_object('handle',ha));
 perform public.edit_community(b,'follow',jsonb_build_object('handle',ha));
 r:=public.my_network('following');
 if r#>>'{people,0,handle}' is distinct from ha or r->>'following'<>'1' or public.community('feed')<>'[]'::jsonb then raise exception 'Quiet follow missing'; end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 r:=public.my_network('followers');
 if r#>>'{people,0,handle}' is distinct from hb or r::text like '%Private name%' or r::text like '%'||b::text||'%' then raise exception 'Incorrect follower projection'; end if;
 update public.profiles set discoverable=false where user_id=a;
 perform set_config('request.jwt.claim.sub',c::text,true);
 if public.my_network('followers')->>'followers'<>'0' or public.my_network('following')->>'following'<>'0' then raise exception 'Foreign network';end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if public.my_network('following')#>>'{people,0,discoverable}' is distinct from 'false' then raise exception 'Unpublished profile';end if;
 perform public.edit_community(b,'unfollow',jsonb_build_object('handle',ha));
 if public.my_network('following')->>'following'<>'0' then raise exception 'Unfollow';end if;
end; $$;
reset role;
set local role anon;
do $$ begin
 begin perform public.my_network('following'); raise exception 'Anonymous read';
 exception when insufficient_privilege then null; end;
end; $$;
reset role;
select 'Required handles and private networks passed' as result;
rollback;
