begin;
set local statement_timeout = '15s';
do $setup$
declare
 u uuid; other_u uuid;
begin
 select id into u from auth.users order by created_at limit 1;
 select id into other_u from auth.users where id <> u order by created_at limit 1;
 if u is null or other_u is null then raise exception 'Two household users required for isolation test'; end if;
 perform set_config('hejhola.test_uid',u::text,true);
 perform set_config('hejhola.test_other_uid',other_u::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
end;
$setup$;
set local role authenticated;
do $test$
declare
 u uuid := current_setting('hejhola.test_uid')::uuid;
 other_u uuid := current_setting('hejhola.test_other_uid')::uuid;
 w uuid;
 ev uuid := gen_random_uuid();
 older_ev uuid := gen_random_uuid();
 session_ev uuid := gen_random_uuid();
 log_ev uuid := gen_random_uuid();
 bad_ev uuid := gen_random_uuid();
 other_ev uuid := gen_random_uuid();
 stamp timestamptz := clock_timestamp();
 payload jsonb;
 old_payload jsonb;
 session_payload jsonb;
 logs_before bigint;
 sessions_before bigint;
 rejected boolean;
begin
 if current_user <> 'authenticated' or auth.uid() is distinct from u then raise exception 'Incorrect test authentication'; end if;
 select id into w from public.words order by id limit 1;
 if w is null then raise exception 'No visible word'; end if;
 select greatest(stamp, coalesce(updated_at + interval '1 second',stamp)) into stamp from public.srs_state where user_id=u and word_id=w;
 if stamp is null then stamp := clock_timestamp(); end if;
 select count(*) into logs_before from public.review_log where user_id=u;
 select count(*) into sessions_before from public.game_sessions where user_id=u;
 payload := jsonb_build_object(
  'log',jsonb_build_object('user_id',u,'word_id',w,'game_type','flashcards','grade','good','correct',true,'response_ms',500,'created_at',stamp),
  'srs',jsonb_build_object('user_id',u,'word_id',w,'ease',2.5,'interval_days',2,'reps',1,'lapses',0,'due_at',stamp+interval '2 days','updated_at',stamp)
 );
 perform public.record_practice(ev,'review',payload);
 perform public.record_practice(ev,'review',payload);
 if (select count(*) from public.practice_events where id=ev) <> 1 then raise exception 'Duplicate event'; end if;
 if (select count(*) from public.review_log where user_id=u) <> logs_before+1 then raise exception 'Duplicate or missing review'; end if;
 if not exists(select 1 from public.srs_state where user_id=u and word_id=w and interval_days=2 and updated_at=stamp) then raise exception 'Review schedule not saved'; end if;
 old_payload := jsonb_set(jsonb_set(payload,'{srs,updated_at}',to_jsonb(stamp-interval '1 hour')),'{srs,interval_days}','1'::jsonb);
 perform public.record_practice(older_ev,'review',old_payload);
 if not exists(select 1 from public.srs_state where user_id=u and word_id=w and interval_days=2 and updated_at=stamp) then raise exception 'Older schedule overwrote newer schedule'; end if;
 session_payload := jsonb_build_object('user_id',u,'game_type','flashcards','score',10,'xp',25,'duration_s',60,'played_at',stamp);
 perform public.record_practice(session_ev,'session',session_payload);
 perform public.record_practice(session_ev,'session',session_payload);
 if (select count(*) from public.game_sessions where user_id=u) <> sessions_before+1 then raise exception 'Duplicate or missing session'; end if;
 perform public.record_practice(log_ev,'log',jsonb_build_object('log',payload->'log'));
 perform public.record_practice(log_ev,'log',jsonb_build_object('log',payload->'log'));
 if (select count(*) from public.review_log where user_id=u) <> logs_before+3 then raise exception 'Duplicate or missing standalone log'; end if;
 rejected := false;
 begin
  perform public.record_practice(bad_ev,'review',jsonb_set(jsonb_set(jsonb_set(payload,'{log,grade}','"invalid"'::jsonb),'{srs,updated_at}',to_jsonb(stamp+interval '1 hour')),'{srs,interval_days}','3'::jsonb));
 exception when check_violation then rejected := true;
 end;
 if not rejected or exists(select 1 from public.practice_events where id=bad_ev) then raise exception 'Failed review retained its event'; end if;
 if not exists(select 1 from public.srs_state where user_id=u and word_id=w and interval_days=2 and updated_at=stamp) then raise exception 'Failed review changed the schedule'; end if;
 rejected := false;
 begin
  perform public.record_practice(other_ev,'session',jsonb_set(session_payload,'{user_id}',to_jsonb(other_u)));
 exception when raise_exception then
  if sqlerrm <> 'Wrong account' then raise; end if;
  rejected := true;
 end;
 if not rejected or exists(select 1 from public.practice_events where id=other_ev) then raise exception 'Wrong-account write allowed'; end if;
 rejected := false;
 begin
  insert into public.practice_events(id,user_id) values(other_ev,other_u);
 exception when insufficient_privilege then rejected := true;
 end;
 if not rejected then raise exception 'Direct wrong-account insert allowed'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',other_u,'role','authenticated')::text,true);
 if exists(select 1 from public.practice_events where id in (ev,older_ev,session_ev,log_ev)) then raise exception 'Another account can read events'; end if;
 perform set_config('request.jwt.claims','{}',true);
 rejected := false;
 begin
  perform public.record_practice(gen_random_uuid(),'session',session_payload);
 exception when raise_exception then
  if sqlerrm <> 'Authentication required' then raise; end if;
  rejected := true;
 end;
 if not rejected then raise exception 'Unauthenticated function call allowed'; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'role','authenticated')::text,true);
 perform set_config('hejhola.test_result','review retry; session retry; log retry; stale schedule; atomic rollback; wrong account; RLS insert; RLS read; missing authentication',true);
end;
$test$;
reset role;
select 'passed' as result, current_setting('hejhola.test_result') as checks, 'All test data rolled back' as cleanup;
rollback;
