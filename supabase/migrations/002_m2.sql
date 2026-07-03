-- M2: let both household members manage shared (owner_id null) packs and words.
-- With only two trusted users, shared content is collaboratively editable:
-- custom shared packs, fixing seed translations, promoting personal packs.

drop policy "users create own packs" on public.packs;
create policy "users create own or shared packs"
  on public.packs for insert to authenticated
  with check (owner_id = auth.uid() or owner_id is null);

drop policy "users update own packs" on public.packs;
create policy "users update own or shared packs"
  on public.packs for update to authenticated
  using (owner_id = auth.uid() or owner_id is null)
  with check (owner_id = auth.uid() or owner_id is null);

drop policy "users manage words in own packs" on public.words;
create policy "users manage words in own or shared packs"
  on public.words for all to authenticated
  using (exists (
    select 1 from public.packs p
    where p.id = pack_id and (p.owner_id = auth.uid() or p.owner_id is null)
  ))
  with check (exists (
    select 1 from public.packs p
    where p.id = pack_id and (p.owner_id = auth.uid() or p.owner_id is null)
  ));
