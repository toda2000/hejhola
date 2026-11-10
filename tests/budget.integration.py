"""Run against an empty disposable Postgres database, never a hosted database.
Requires psycopg2 and TEST_DATABASE_URL; the caller owns cluster cleanup.
"""
import os
import hashlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import psycopg2

url = os.environ['TEST_DATABASE_URL']
assert '127.0.0.1' in url or 'localhost' in url, 'Disposable local database only'
secret = 'server-only-test-capability'
hash_value = hashlib.sha256(secret.encode()).hexdigest()
users = ['10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002']
def connection(user=users[0], role='authenticated'):
    con = psycopg2.connect(url)
    with con.cursor() as cur:
        cur.execute('set role ' + role)
        cur.execute("select set_config('test.uid',%s,false)", (user,))
    return con

with psycopg2.connect(url) as con, con.cursor() as cur:
    cur.execute("""create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key); create table public.profiles(id uuid primary key);
      create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
      create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;
      grant usage on schema auth to authenticated,anon;
      grant execute on function auth.uid(),auth.jwt() to authenticated,anon;""")
    for user in users:
        cur.execute('insert into auth.users values(%s); insert into public.profiles values(%s)', (user,user))
    cur.execute((Path(__file__).parents[1] / 'supabase/migrations/20261110180758_speaking_budget.sql').read_text())

def reserve(i):
    with connection(users[i % 2]) as con, con.cursor() as cur:
        cur.execute("select public.reserve_ai_budget('translate', '0000000000000000000000000000000000000000000000000000000000000000')")
        return cur.fetchone()[0]['allowed']
with ThreadPoolExecutor(max_workers=16) as pool:
    allowed = list(pool.map(reserve, range(125)))
assert sum(allowed) == 100, sum(allowed)
with connection() as con, con.cursor() as cur:
    cur.execute('select public.ai_budget_status()')
    status = cur.fetchone()[0]
    assert status['remaining_cents'] == 0 and status['reserved_cents'] == 200
    cur.execute("select public.reserve_ai_budget('voice', %s)", (hash_value,))
    assert not cur.fetchone()[0]['allowed']

for statement, role in [
    ('select * from ai_private.reservations', 'authenticated'),
    ('update ai_private.settings set daily_cents=9999', 'authenticated'),
    ("select public.reserve_ai_budget('translate', '0000000000000000000000000000000000000000000000000000000000000000')", 'anon'),
    ("select public.reserve_ai_budget('cheap', '0000000000000000000000000000000000000000000000000000000000000000')", 'authenticated'),
]:
    try:
        with connection(role=role) as con, con.cursor() as cur: cur.execute(statement)
    except psycopg2.Error: pass
    else: raise AssertionError('Forbidden operation succeeded: ' + statement)

with psycopg2.connect(url) as con, con.cursor() as cur:
    cur.execute("update ai_private.reservations set budget_day=budget_day-1, created_at=created_at-interval '1 day'")
with connection() as con, con.cursor() as cur:
    cur.execute('select public.ai_budget_status()')
    assert cur.fetchone()[0]['remaining_cents'] == 200
    cur.execute("select public.reserve_ai_budget('voice', %s)", (hash_value,))
    lease = cur.fetchone()[0]; assert lease['allowed'] and lease['cents'] == 75
    cur.execute("select public.reserve_ai_budget('voice', %s)", (hash_value,))
    assert cur.fetchone()[0]['reason'] == 'busy'
with connection(users[1]) as con, con.cursor() as cur:
    cur.execute("select public.reserve_ai_budget('free', %s)", (hash_value,))
    assert cur.fetchone()[0]['reason'] == 'budget'
try:
    with connection(users[1]) as con, con.cursor() as cur:
        cur.execute('select public.ai_guard_state(%s,%s)', (lease['id'],secret))
except psycopg2.Error: pass
else: raise AssertionError('Cross-account guard access')
# The same account cannot forge watchdog readiness without the server capability.
for guessed in ['', 'wrong', hash_value]:
    try:
        with connection() as con, con.cursor() as cur:
            cur.execute('select public.ai_guard_state(%s,%s,2)', (lease['id'],guessed))
    except psycopg2.Error: pass
    else: raise AssertionError('Forged watchdog readiness')
with connection() as con, con.cursor() as cur:
    cur.execute('select public.ai_guard_state(%s,%s,1)', (lease['id'],secret)); assert cur.fetchone()[0] == 0
    cur.execute('select public.ai_guard_state(%s,%s,2)', (lease['id'],secret)); assert cur.fetchone()[0] == 1
    cur.execute('select public.ai_guard_state(%s,%s)', (lease['id'],secret)); assert cur.fetchone()[0] == 2
with psycopg2.connect(url) as con, con.cursor() as cur: cur.execute('delete from ai_private.settings')
try:
    with connection() as con, con.cursor() as cur: cur.execute("select public.reserve_ai_budget('translate', '0000000000000000000000000000000000000000000000000000000000000000')")
except psycopg2.Error: pass
else: raise AssertionError('Missing configuration failed open')
print('PASS: 125 concurrent reservations, exact $2 cap, shared accounts, UTC rollover, role isolation, fixed prices, start throttling and fail-closed configuration')
