-- Starred words: personal favorites, drillable as their own game mode.
create table public.starred_words (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id uuid not null references public.words (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.starred_words enable row level security;

create policy "users manage own stars"
  on public.starred_words for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
