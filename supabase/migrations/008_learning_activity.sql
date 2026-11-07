-- Extend existing records without replacing vocabulary or schedules.
alter table public.words add column if not exists sv_answers text[];
alter table public.words add column if not exists es_answers text[];
alter table public.words add column if not exists learning_note text;

-- A missing row meant the saving flow never activated this collection.
-- An explicit false row is the learner's choice and must survive.
insert into public.user_pack_state(user_id, pack_id, active)
select owner_id, id, true from public.packs
where owner_id is not null and slug in ('stories-' || owner_id, 'speaking-' || owner_id)
on conflict(user_id, pack_id) do nothing;

create table public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check(kind in ('story','speaking')),
  content_id text not null check(length(content_id) between 1 and 80),
  language text not null check(language in ('sv','es')),
  position integer not null default 0 check(position between 0 and 1000),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key(user_id,kind,content_id,language)
);
alter table public.learning_progress enable row level security;
revoke all on public.learning_progress from public, anon, authenticated;
grant select, insert, update on public.learning_progress to authenticated;
create policy "own learning progress" on public.learning_progress
for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create function public.record_learning_activity(p_event_id uuid, p_payload jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  inserted uuid;
  previous_completed timestamptz;
  activity_kind text := p_payload->>'kind';
  content text := p_payload->>'content_id';
  lang text := p_payload->>'language';
  pos integer := (p_payload->>'position')::integer;
  stamp timestamptz := (p_payload->>'updated_at')::timestamptz;
  done boolean := coalesce((p_payload->>'complete')::boolean, false);
  duration integer := coalesce((p_payload->>'duration_s')::integer, 0);
begin
  if uid is null or (p_payload->>'user_id')::uuid is distinct from uid then
    raise exception 'Wrong account';
  end if;
  if stamp is null or pos is null or duration not between 0 and 86400 then
    raise exception 'Invalid activity';
  end if;
  insert into practice_events(id,user_id) values(p_event_id,uid)
    on conflict(id) do nothing returning id into inserted;
  if inserted is null then return; end if;
  -- Serialize first completion even if two devices finish the same story.
  insert into learning_progress(user_id,kind,content_id,language,updated_at)
    values(uid,activity_kind,content,lang,stamp) on conflict do nothing;
  select completed_at into previous_completed from learning_progress
    where user_id=uid and kind=activity_kind and content_id=content and language=lang for update;
  update learning_progress set position=greatest(position,pos),
    updated_at=greatest(updated_at,stamp),
    completed_at=case when done then greatest(completed_at,stamp) else completed_at end
    where user_id=uid and kind=activity_kind and content_id=content and language=lang;
  if done and (activity_kind='speaking' or previous_completed is null) then
    insert into game_sessions(user_id,game_type,score,xp,duration_s,played_at)
      values(uid,activity_kind || ':' || lang || ':' || content,0,15,duration,stamp);
  end if;
end;
$$;
revoke all on function public.record_learning_activity(uuid,jsonb) from public, anon;
grant execute on function public.record_learning_activity(uuid,jsonb) to authenticated;
