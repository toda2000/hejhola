-- Pickable mascots. Null = default for the user's target language
-- (moose for Swedish, llama for Spanish).
alter table public.profiles
  add column mascot text check (mascot in ('moose', 'llama', 'raccoon', 'gorilla'));
