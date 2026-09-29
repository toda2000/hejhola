# Migration 007: execution record

Applied to the existing HejHola project `payvwnjxolprgeolrjix` on 2026-09-29 UTC (2026-09-30 in Sweden).

- Source: `supabase/migrations/007_reliable_practice.sql`.
- Supabase migration name: `reliable_practice`.
- Supabase migration version: `20260929225128`.
- Project identity was checked against the local `VITE_SUPABASE_URL`.
- The migration was applied through the Supabase plugin. The application was not published.

## Changes before application

The prepared migration was tightened to account for the project's default grants: anonymous users cannot execute the new function or access the new table; authenticated users get SELECT and INSERT on the event table, without TRUNCATE. The function remains SECURITY INVOKER and respects existing RLS. A user_id index was added, and a null event kind is rejected.

## Verified

`supabase/tests/007_reliable_practice.sql` ran against the actual database with the authenticated role and account claims. It uses temporary writes within BEGIN/ROLLBACK.

- A repeated review, completed session or standalone log creates exactly one corresponding entry.
- Older review state cannot replace newer review state.
- An invalid review rolls back both the event and the schedule update.
- An account cannot submit another account's event or read another account's event IDs.
- Direct insertion of another account's event is denied by RLS.
- Missing authentication is rejected.
- An actual request to the public REST RPC endpoint was rejected with HTTP 401 / PostgreSQL code 42501, permission denied for function record_practice. This also verified that the function was visible to the API.

Post-test verification confirmed unchanged row counts: 2 users, 466 words, 190 schedules, 669 review logs and 85 sessions. The new practice_events table contained zero rows after rollback. PostgreSQL identity sequences may advance during rolled-back test inserts; this does not add progress records.

Real browser sign-in and an authenticated browser round were not tested as part of this migration. Existing accounts, vocabulary and progress were retained.

## Existing advisor notices

The security advisor reported no notice on the new function or event table. It did flag existing settings, which were not changed by this migration:

- `public.handle_new_user()` has SECURITY DEFINER and EXECUTE grants to anon and authenticated. This needs a separate assessment of its trigger semantics and API exposure; the advisory alone does not establish that an unauthenticated caller can exploit it. [Anonymous execution advisory](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable), [authenticated execution advisory](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable).
- Leaked password protection is disabled. [Supabase password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

Earlier database changes are not registered in Supabase migration history; this application recorded only the new migration. Do not blindly push the entire local migration directory with the CLI without reconciling that existing history.
