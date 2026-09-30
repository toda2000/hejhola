# HejHola

A personal Swedish–Spanish language studio for two people learning in opposite directions. A shared word collection, short recall exercises and everyday conversations sit on top of a spaced repetition schedule. Spanish vocabulary follows the household’s Chilean usage where the seed data defines it.

## Design

The daily trail recommends review, recall, listening and sentence practice. Every skill remains open; the trail does not represent locked course units or completed lessons. Review counts, streaks and XP come from the existing schedule and session history.

The visual direction draws on [Duolingo's guided learning path](https://blog.duolingo.com/new-duolingo-home-screen-design/) and [consistent core tabs](https://blog.duolingo.com/core-tabs-redesign/), [Babbel's review approach](https://www.babbel.com/spaced-repetition-language-learning) and [Busuu's vocabulary review](https://help.busuu.com/hc/en-us/articles/16941990776593-How-can-I-review-my-vocabulary), researched on 2026-09-30. HejHola uses its own mascot characters, word content and colours. Rounded type, raised controls, visible goals and deliberate correction screens carry through the app.

Nunito is served locally under the SIL Open Font License in `public/fonts/OFL-Nunito.txt` and included in the offline application cache. Demo pages make no external font requests.

## Run locally

Use Node 22.18 or later.

```sh
npm install
cp .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for household sign-in.
npm run dev
```

The demo works without Supabase configuration. Open `http://localhost:5173/?demo=es` or `?demo=sv`. Luca and Alma are fictional profiles, and their sample activity is generated locally. Demo practice, words and preferences use separate browser storage; the demo does not create a Supabase client or send data to production. Choose Sign out to leave the demo, or open `?demo=off`.

`npm run demo:generate` rebuilds the demo word corpus from the public SQL seed files. It never reads account data. Clear the `hejhola-demo-data-v1` browser storage entry to reset sample progress after updating the corpus.

## What learning does

- Up to ten new words per day; due reviews come first. Active collections determine the word pool.
- Flashcards move from recognition to production after two successful reviews. Again repeats a card in the round and schedules another review in ten minutes.
- Quiz games use due and new words first. Extra arcade words earn practice XP without resetting a not-yet-due review schedule. Tricky and starred drills deliberately review their selected words early.
- Translation accepts an omitted article, but a supplied incorrect article and missing accents are shown as near misses. Near misses do not count as correct and are scheduled for another review. Dictation also requires the article.
- Written-answer exercises wait for Continue, so the learner can read the correction. Sentence Builder accepts the explicitly curated alternative orders in `src/content/sentences.ts`.
- XP represents completed game sessions, rather than language proficiency. Total XP includes the full recorded history. Accuracy includes all logged word answers; very small samples are labelled. Conversation and sentence exercises do not produce word-level accuracy records.
- A mastered word has a review interval of at least seven days; this is a scheduling indicator. Tiers group difficulty and are not locked. A streak counts days that reach the current daily XP goal, with one missed day forgiven after seven completed days before that gap. Changing the goal also changes the historical streak calculation.

The UI is in English so both household learners share the same navigation. Listening uses device voices, with no AI API. Pronunciation quality depends on the available voice and needs checking on the actual device. The Chilean corpus and dialogue explanations should still be reviewed by a native speaker.

## Data, saving and offline use

The app uses React, TypeScript, Vite, Tailwind and Supabase Auth/Postgres. Household signup stays disabled: accounts are created privately in the Supabase dashboard. Existing RLS policies allow the two signed-in household members to share profiles, sessions and shared collections; this is not a general multi-household service.

Practice events are persisted before being sent, in an account-specific queue within browser storage. The status indicator distinguishes a synced result from practice waiting on the device. Reopening the app, reconnecting, returning to the tab or pressing Retry attempts synchronization. An account’s queued events are never replayed as another user. Signing out clears that account’s read cache; pending practice stays on the device for the same account to resume later. Do not clear browser storage while practice is pending.

The PWA caches the application shell. Successful reads are cached per account for up to fourteen days and can be used when the browser reports offline. Previously visited content can therefore be practised offline while a local session remains available. First login and content that has never been loaded require a connection. Collection edits, settings and duel scores require successful server writes. Duel-score retry keeps the current round in the open tab; it is not part of the durable practice queue. Boss conversation completion badges remain on that device.

If browser storage is unavailable or full, the app warns the learner to keep the tab open. Clearing storage or losing that tab can lose practice that has not reached the server. Account tokens are managed by the Supabase SDK; the application read cache and practice queue do not contain authorization headers.

### Required database update before release

Apply `supabase/migrations/007_reliable_practice.sql` to the existing project **before publishing this version**. It adds `record_practice`, which atomically saves a review and its schedule, or a completed session. Event IDs make retries idempotent, and older schedule updates cannot overwrite newer ones. The function uses the caller’s existing RLS permissions.

The app can run against the previous schema through a compatibility path. That path retains failed writes and shows their status, but cannot guarantee exactly-once logs if the server commits a write and its response is lost. Migration 007 removes that ambiguity. Migration 007 was applied and verified on the existing HejHola project on 2026-09-29 UTC (2026-09-30 in Sweden), with Supabase migration version `20260929225128`. See `supabase/MIGRATION_007_RESULT.md` for the execution record and `supabase/tests/007_reliable_practice.sql` for repeatable transactional checks. Builds and demos never apply SQL migrations.

For a new Supabase project, run migrations 001–007 in order, then `seed.sql`, `seed_level2.sql`, `seed_level3.sql`, `seed_examples.sql`, `seed_examples2.sql` and `seed_chilean.sql`. Create the two household accounts in Authentication → Users and disable public signup. Use only a public publishable/anon key in `VITE_SUPABASE_ANON_KEY`; never a service-role key. RLS, rather than hiding this public key, provides the database permissions.

There are no paid AI calls in this version. Scores and XP remain client-reported, suitable for a personal project rather than a competitive public leaderboard.

## Checks

```sh
npm test
npm run lint
npm run build
npm run test:browser
```

Unit tests cover answer matching, accents, sentence alternatives, review intervals, history pagination, streak rules and queue failure/reload/account isolation. The optional browser check uses an installed Chrome through CDP, with a fresh temporary profile and fictional demo data. On Windows it locates the normal Chrome installation; set `HEJHOLA_CHROME` to another executable path if needed. It checks all main routes, a completed practice round, corrections, word editing/import, preference persistence and widths of 1440, 390 and 320 pixels. Screenshots are written to a temporary folder.

The local upgrade was also checked with intercepted Supabase requests to simulate failed reads, failed deletes and unsynced rounds. No production account writes were needed for those checks. The prepared SQL migration still needs validation against an actual Supabase project, and voice quality and real-account sign-in need testing on the household’s devices.

## Files to start with

- `src/components/AppLayout.tsx`, `src/studio.css`: navigation, responsive layout and visual system.
- `src/pages/Home.tsx`, `Practice.tsx`, `PackDetail.tsx`: daily practice, exercise discovery and editable collections.
- `src/games/common.tsx`, `TypingExercise.tsx`: shared round logic, errors and written-answer feedback.
- `src/lib/srs.ts`, `queue.ts`, `game.ts`: scheduling and practice recording.
- `src/lib/outbox.ts`, `writes.ts`, `read-cache.ts`: persistence, synchronization and account-scoped offline reads.
- `src/lib/demo.ts`, `scripts/generate-demo.cjs`: fictional demo adapter and public corpus generation.

Netlify deployment uses `netlify.toml`, with `npm run build` and `dist`. Configure the two public Vite environment values in Netlify. Local edits and running tests do not publish the app; pushing the connected repository may trigger its existing Netlify deployment.
