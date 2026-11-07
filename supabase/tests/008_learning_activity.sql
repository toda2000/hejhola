-- All test writes roll back, including XP and learning history.
begin;
set local statement_timeout = '15s';
do $setup$
declare u uuid; other_u uuid;
begin
  select id into u from auth.users order by created_at limit 1;
  select id into other_u from auth.users where id <> u order by created_at limit 1;
  if other_u is null then raise exception 'Two accounts required'; end if;
  perform set_config('hejhola.test_other', other_u::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub',u,'role','authenticated')::text, true);
end;
$setup$;
set local role authenticated;
do $test$
declare
  u uuid := auth.uid();
  event uuid := gen_random_uuid();
  content text := 'test-' || gen_random_uuid();
  stamp timestamptz := now();
  payload jsonb;
  before_sessions bigint;
  rejected boolean := false;
begin
  select count(*) into before_sessions from game_sessions where user_id=u;
  payload := jsonb_build_object('user_id',u,'kind','story','content_id',content,'language','es',
    'position',5,'complete',false,'duration_s',30,'updated_at',stamp);
  perform record_learning_activity(event,payload);
  perform record_learning_activity(event,payload);
  if (select count(*) from learning_progress where content_id=content) <> 1 then raise exception 'Missing or duplicate progress'; end if;
  if (select count(*) from game_sessions where user_id=u) <> before_sessions then raise exception 'Reading position earned XP'; end if;
  payload := payload || jsonb_build_object('complete',true,'position',10);
  perform record_learning_activity(gen_random_uuid(),payload);
  perform record_learning_activity(gen_random_uuid(),payload);
  if (select count(*) from game_sessions where user_id=u) <> before_sessions+1 then raise exception 'Repeated story completion earned XP'; end if;
  if not exists(select 1 from game_sessions where game_type='story:es:'||content and xp=15) then raise exception 'Missing story XP'; end if;
  perform record_learning_activity(gen_random_uuid(),payload || jsonb_build_object('position',2,'complete',false,'updated_at',stamp-interval '1 day'));
  if not exists(select 1 from learning_progress where content_id=content and position=10 and completed_at=stamp and updated_at=stamp) then raise exception 'Stale reading position overwrote completion'; end if;
  perform record_learning_activity(gen_random_uuid(),payload || jsonb_build_object('language','sv'));
  if (select count(*) from learning_progress where content_id=content) <> 2 then raise exception 'Languages not independent'; end if;
  event := gen_random_uuid();
  payload := payload || jsonb_build_object('kind','speaking');
  perform record_learning_activity(event,payload);
  perform record_learning_activity(event,payload);
  perform record_learning_activity(gen_random_uuid(),payload);
  if (select count(*) from game_sessions where user_id=u) <> before_sessions+4 then raise exception 'Speaking retry or repeat count incorrect'; end if;
  begin
    perform record_learning_activity(gen_random_uuid(),payload || jsonb_build_object('user_id',current_setting('hejhola.test_other')));
  exception when raise_exception then
    if sqlerrm <> 'Wrong account' then raise; end if;
    rejected := true;
  end;
  if not rejected then raise exception 'Wrong-account write allowed'; end if;
  rejected := false;
  begin
    insert into learning_progress(user_id,kind,content_id,language) values(current_setting('hejhola.test_other')::uuid,'story',content,'es');
  exception when insufficient_privilege then rejected := true;
  end;
  if not rejected then raise exception 'RLS insert isolation failed'; end if;
  if exists(select 1 from learning_progress where user_id<>u) then raise exception 'RLS read isolation failed'; end if;
end;
$test$;
rollback;
select 'PASS: retry, first story XP, repeated speaking XP, language separation, stale progress and account isolation; all writes rolled back' as result;
