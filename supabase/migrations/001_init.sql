-- HejHola schema, M1
-- Run in the Supabase SQL editor (or supabase db push).

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  target_language text check (target_language in ('sv', 'es')),
  daily_goal int not null default 30,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Both partners see each other's profile (scoreboard), but edit only their own.
create policy "profiles are visible to authenticated users"
  on public.profiles for select to authenticated using (true);
create policy "users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Auto-create a profile row on signup.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- packs ----------
create table public.packs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null,
  level int not null default 1 check (level between 1 and 3),
  -- null = shared (curated or promoted); set = personal pack of that user
  owner_id uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.packs enable row level security;

create policy "shared and own packs are visible"
  on public.packs for select to authenticated
  using (owner_id is null or owner_id = auth.uid());
create policy "users create own packs"
  on public.packs for insert to authenticated
  with check (owner_id = auth.uid());
create policy "users update own packs"
  on public.packs for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid() or owner_id is null);
create policy "users delete own packs"
  on public.packs for delete to authenticated
  using (owner_id = auth.uid());

-- ---------- words ----------
create table public.words (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid not null references public.packs (id) on delete cascade,
  sv text not null,
  es text not null,
  sv_example text,
  es_example text,
  created_at timestamptz not null default now(),
  unique (pack_id, sv, es)
);

alter table public.words enable row level security;

create policy "words of visible packs are visible"
  on public.words for select to authenticated
  using (exists (
    select 1 from public.packs p
    where p.id = pack_id and (p.owner_id is null or p.owner_id = auth.uid())
  ));
create policy "users manage words in own packs"
  on public.words for all to authenticated
  using (exists (
    select 1 from public.packs p
    where p.id = pack_id and p.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.packs p
    where p.id = pack_id and p.owner_id = auth.uid()
  ));

-- ---------- user_pack_state ----------
-- Which packs feed a user's learning queue. No row = pack inactive.
create table public.user_pack_state (
  user_id uuid not null references auth.users (id) on delete cascade,
  pack_id uuid not null references public.packs (id) on delete cascade,
  active boolean not null default true,
  primary key (user_id, pack_id)
);

alter table public.user_pack_state enable row level security;

create policy "users manage own pack state"
  on public.user_pack_state for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- srs_state ----------
create table public.srs_state (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id uuid not null references public.words (id) on delete cascade,
  ease real not null default 2.5,
  interval_days real not null default 0,
  reps int not null default 0,
  lapses int not null default 0,
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.srs_state enable row level security;

create policy "users manage own srs state"
  on public.srs_state for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- review_log ----------
create table public.review_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id uuid not null references public.words (id) on delete cascade,
  game_type text not null,
  grade text not null check (grade in ('again', 'hard', 'good', 'easy')),
  correct boolean not null,
  response_ms int,
  created_at timestamptz not null default now()
);

alter table public.review_log enable row level security;

create policy "users insert own reviews"
  on public.review_log for insert to authenticated
  with check (user_id = auth.uid());
create policy "users read own reviews"
  on public.review_log for select to authenticated
  using (user_id = auth.uid());

-- ---------- game_sessions ----------
create table public.game_sessions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  game_type text not null,
  score int not null default 0,
  xp int not null default 0,
  duration_s int not null default 0,
  played_at timestamptz not null default now()
);

alter table public.game_sessions enable row level security;

create policy "users insert own sessions"
  on public.game_sessions for insert to authenticated
  with check (user_id = auth.uid());
-- Both partners can read sessions: powers the shared scoreboard in M3.
create policy "sessions are visible to authenticated users"
  on public.game_sessions for select to authenticated using (true);

-- ---------- indexes ----------
create index srs_state_due_idx on public.srs_state (user_id, due_at);
create index words_pack_idx on public.words (pack_id);
create index review_log_user_idx on public.review_log (user_id, created_at);
create index game_sessions_user_idx on public.game_sessions (user_id, played_at);
