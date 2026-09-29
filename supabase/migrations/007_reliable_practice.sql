-- Apply before deployment for atomic, idempotent practice saves.
create table if not exists public.practice_events (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.practice_events enable row level security;
-- Supabase default grants include anon and broader table privileges.
revoke all on table public.practice_events from anon, authenticated;
grant select, insert on table public.practice_events to authenticated;
create index if not exists practice_events_user_id_idx on public.practice_events(user_id);
create policy "users read own practice events" on public.practice_events
  for select to authenticated using (user_id = auth.uid());
create policy "users insert own practice events" on public.practice_events
  for insert to authenticated with check (user_id = auth.uid());
create or replace function public.record_practice(p_event_id uuid, p_kind text, p_payload jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  entry jsonb;
  state jsonb;
  inserted uuid;
begin
  if uid is null then raise exception 'Authentication required'; end if;
  if p_kind is null or p_kind not in ('review', 'log', 'session') then raise exception 'Invalid practice event'; end if;
  entry := case when p_kind = 'session' then p_payload else p_payload->'log' end;
  if (entry->>'user_id')::uuid is distinct from uid then raise exception 'Wrong account'; end if;
  insert into practice_events(id,user_id) values(p_event_id,uid)
    on conflict(id) do nothing returning id into inserted;
  if inserted is null then return; end if;
  if p_kind = 'review' then
    state := p_payload->'srs';
    if (state->>'user_id')::uuid is distinct from uid
       or (state->>'word_id')::uuid is distinct from (entry->>'word_id')::uuid
       or (state->>'ease')::real < 1.3 or (state->>'interval_days')::real not between 0 and 365
       or (state->>'reps')::int < 0 or (state->>'lapses')::int < 0 then raise exception 'Invalid review state'; end if;
    insert into srs_state(user_id,word_id,ease,interval_days,reps,lapses,due_at,updated_at)
    values(uid,(state->>'word_id')::uuid,(state->>'ease')::real,(state->>'interval_days')::real,
      (state->>'reps')::int,(state->>'lapses')::int,(state->>'due_at')::timestamptz,(state->>'updated_at')::timestamptz)
    on conflict(user_id,word_id) do update set ease=excluded.ease,interval_days=excluded.interval_days,
      reps=excluded.reps,lapses=excluded.lapses,due_at=excluded.due_at,updated_at=excluded.updated_at
    where srs_state.updated_at <= excluded.updated_at;
  end if;
  if p_kind = 'session' then
    if (entry->>'xp')::int not between 0 and 1000 or (entry->>'duration_s')::int not between 0 and 86400 then raise exception 'Invalid session'; end if;
    insert into game_sessions(user_id,game_type,score,xp,duration_s,played_at)
    values(uid,entry->>'game_type',(entry->>'score')::int,(entry->>'xp')::int,(entry->>'duration_s')::int,(entry->>'played_at')::timestamptz);
  else
    if not exists(select 1 from words where id=(entry->>'word_id')::uuid) then raise exception 'Word unavailable'; end if;
    insert into review_log(user_id,word_id,game_type,grade,correct,response_ms,created_at)
    values(uid,(entry->>'word_id')::uuid,entry->>'game_type',entry->>'grade',(entry->>'correct')::boolean,
      (entry->>'response_ms')::int,(entry->>'created_at')::timestamptz);
  end if;
end;
$$;
revoke all on function public.record_practice(uuid,text,jsonb) from public, anon;
grant execute on function public.record_practice(uuid,text,jsonb) to authenticated;
