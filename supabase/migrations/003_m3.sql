-- M3: weekly duel tables + partner visibility for the scoreboard.

-- The scoreboard shows each other's mastered-word counts, so SRS state
-- becomes readable (not writable) across the household.
create policy "srs state visible to authenticated users"
  on public.srs_state for select to authenticated using (true);

-- ---------- duels ----------
-- One row per ISO week. First player to open the duel creates it and
-- freezes the word list; unique(week) makes the race safe.
create table public.duels (
  id bigint generated always as identity primary key,
  week text not null unique,
  word_ids uuid[] not null,
  created_at timestamptz not null default now()
);

alter table public.duels enable row level security;

create policy "duels visible to authenticated users"
  on public.duels for select to authenticated using (true);
create policy "authenticated users create duels"
  on public.duels for insert to authenticated with check (true);

-- ---------- duel_results ----------
-- One row per user per game segment. Primary key blocks replays.
create table public.duel_results (
  duel_id bigint not null references public.duels (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  game_type text not null check (game_type in ('choice', 'type', 'scramble')),
  score int not null default 0,
  played_at timestamptz not null default now(),
  primary key (duel_id, user_id, game_type)
);

alter table public.duel_results enable row level security;

create policy "duel results visible to authenticated users"
  on public.duel_results for select to authenticated using (true);
create policy "users insert own duel results"
  on public.duel_results for insert to authenticated
  with check (user_id = auth.uid());
