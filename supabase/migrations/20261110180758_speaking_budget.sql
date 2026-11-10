-- Private household allowance. Costs are conservative reservations, not invoices.
-- Browser roles can reserve a fixed operation price but cannot choose prices,
-- change the cap, refund reservations, read the ledger or impersonate another user.
create schema if not exists ai_private;
revoke all on schema ai_private from public, anon, authenticated;
-- Freeze the existing household membership; new sign-ups do not acquire AI access.
create table ai_private.members (user_id uuid primary key references auth.users(id) on delete cascade);
insert into ai_private.members select id from public.profiles;
alter table ai_private.members enable row level security;
create table ai_private.settings (singleton boolean primary key default true check(singleton), daily_cents integer not null check(daily_cents >= 0));
insert into ai_private.settings values (true, 200);
create table ai_private.reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  budget_day date not null default (now() at time zone 'UTC')::date,
  kind text not null,
  cents integer not null check(cents > 0),
  guard_state integer not null default 0 check(guard_state between 0 and 3),
  guard_hash text not null check(guard_hash ~ '^[0-9a-f]{64}$')
);
create index reservations_budget_day on ai_private.reservations(budget_day);
alter table ai_private.settings enable row level security;
alter table ai_private.reservations enable row level security;

create function public.reserve_ai_budget(p_kind text, p_guard_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); cap integer; spent integer; price integer; lease uuid;
  today date := (now() at time zone 'UTC')::date;
begin
  if uid is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false)
    or not exists(select 1 from ai_private.members where user_id = uid) then raise exception 'Household sign-in required'; end if;
  price := case p_kind when 'voice' then 75 when 'free' then 150 when 'retry' then 25
    when 'listen' then 25 when 'translate' then 2 when 'recap' then 6 else null end;
  if price is null then raise exception 'Unknown operation'; end if;
  -- One row lock serializes admission across accounts, tabs and Netlify instances.
  select daily_cents into cap from ai_private.settings where singleton for update;
  if cap is null then raise exception 'Spending control unavailable'; end if;
  select coalesce(sum(cents),0) into spent from ai_private.reservations where budget_day = today;
  if p_kind in ('voice','free','retry','listen') and exists (
    select 1 from ai_private.reservations where user_id = uid and kind in ('voice','free','retry','listen')
    and created_at > now() - interval '20 seconds'
  ) then return jsonb_build_object('allowed',false,'reason','busy'); end if;
  if spent + price > cap then return jsonb_build_object('allowed',false,'reason','budget'); end if;
  insert into ai_private.reservations(user_id,kind,cents,guard_hash) values(uid,p_kind,price,p_guard_hash) returning id into lease;
  return jsonb_build_object('allowed',true,'id',lease,'cents',price,'remaining_cents',cap-spent-price);
end $$;

create function public.ai_budget_status() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cap integer; spent integer;
begin
  if auth.uid() is null or not exists(select 1 from ai_private.members where user_id = auth.uid()) then raise exception 'Sign-in required'; end if;
  select daily_cents into cap from ai_private.settings where singleton;
  if cap is null then raise exception 'Spending control unavailable'; end if;
  select coalesce(sum(cents),0) into spent from ai_private.reservations where budget_day = (now() at time zone 'UTC')::date;
  return jsonb_build_object('limit_cents',cap,'reserved_cents',spent,'remaining_cents',greatest(0,cap-spent),
    'resets_at',(((now() at time zone 'UTC')::date + 1)::timestamp at time zone 'UTC'));
end $$;

-- No refund path. Guard transitions cannot restore allowance or extend a call.
create function public.ai_guard_state(p_id uuid, p_secret text, p_next integer default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare state integer;
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  select guard_state into state from ai_private.reservations where id = p_id and user_id = auth.uid()
    and guard_hash = encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') for update;
  if state is null then raise exception 'Unknown reservation'; end if;
  if p_next is not null and p_next between 1 and 3 and p_next > state then
    update ai_private.reservations set guard_state = p_next where id = p_id;
  end if;
  return state;
end $$;
revoke all on function public.reserve_ai_budget(text,text), public.ai_budget_status(), public.ai_guard_state(uuid,text,integer) from public, anon;
grant execute on function public.reserve_ai_budget(text,text), public.ai_budget_status(), public.ai_guard_state(uuid,text,integer) to authenticated;
