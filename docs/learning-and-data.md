# Learning rules, data and offline use

How practice is scheduled and scored, where data is stored, and what works offline. Moved here from the README; the wording is unchanged.

## What learning does

- Up to ten new words per day; due reviews come first. Active collections determine the word pool.
- Flashcards move from recognition to production after two successful reviews. Again repeats a card in the round and schedules another review in ten minutes.
- Quiz games use due and new words first. Extra arcade words earn practice XP without resetting a not-yet-due review schedule. Tricky and starred drills deliberately review their selected words early.
- Translation accepts an omitted article, but a supplied incorrect article and missing accents are shown as near misses. Near misses do not count as correct and are scheduled for another review. Dictation also requires the article.
- Written-answer exercises wait for Continue, so the learner can read the correction. Sentence Builder accepts the explicitly curated alternative orders in `src/content/sentences.ts`.
- XP represents completed game sessions, rather than language proficiency. Total XP includes the full recorded history. Accuracy includes all logged word answers; very small samples are labelled. Conversation and sentence exercises do not produce word-level accuracy records.
- A mastered word has a review interval of at least seven days; this is a scheduling indicator. Tiers group difficulty and are not locked. A streak counts days that reach the current daily XP goal, with one missed day forgiven after seven completed days before that gap. Changing the goal also changes the historical streak calculation.

The UI is in English so both household learners share the same navigation. The listening games use device voices. Live speaking uses OpenAI. Pronunciation quality needs checking on the actual device. The Chilean corpus and dialogue explanations should still be reviewed by a native speaker.

## Data, saving and offline use

The app uses React, TypeScript, Vite, Tailwind and Supabase Auth/Postgres. Household signup stays disabled: accounts are created privately in the Supabase dashboard. Existing RLS policies allow the two signed-in household members to share profiles, sessions and shared collections; this is not a general multi-household service.

Practice events are persisted before being sent, in an account-specific queue within browser storage. The status indicator distinguishes a synced result from practice waiting on the device. Reopening the app, reconnecting, returning to the tab or pressing Retry attempts synchronization. An account’s queued events are never replayed as another user. Signing out clears that account’s read cache; pending practice stays on the device for the same account to resume later. Do not clear browser storage while practice is pending.

The PWA caches the application shell. Successful reads are cached per account for up to fourteen days and can be used when the browser reports offline. Previously visited content can therefore be practised offline while a local session remains available. First login and content that has never been loaded require a connection. Collection edits, settings and duel scores require successful server writes. Duel-score retry keeps the current round in the open tab; it is not part of the durable practice queue. Boss conversation completion badges remain on that device.

If browser storage is unavailable or full, the app warns the learner to keep the tab open. Clearing storage or losing that tab can lose practice that has not reached the server. Account tokens are managed by the Supabase SDK; the application read cache and practice queue do not contain authorization headers.

## Required database update before release

Apply `supabase/migrations/007_reliable_practice.sql` to the existing project **before publishing this version**. It adds `record_practice`, which atomically saves a review and its schedule, or a completed session. Event IDs make retries idempotent, and older schedule updates cannot overwrite newer ones. The function uses the caller’s existing RLS permissions.

The app can run against the previous schema through a compatibility path. That path retains failed writes and shows their status, but cannot guarantee exactly-once logs if the server commits a write and its response is lost. Migration 007 removes that ambiguity. Migration 007 was applied and verified on the existing HejHola project on 2026-09-29 UTC (2026-09-30 in Sweden), with Supabase migration version `20260929225128`. See `supabase/MIGRATION_007_RESULT.md` for the execution record and `supabase/tests/007_reliable_practice.sql` for repeatable transactional checks. Builds and demos never apply SQL migrations.

For a new Supabase project, run migrations 001–008 in order, then `seed.sql`, `seed_level2.sql`, `seed_level3.sql`, `seed_examples.sql`, `seed_examples2.sql` and `seed_chilean.sql`. Create the two household accounts in Authentication → Users and disable public signup. Use only a public publishable/anon key in `VITE_SUPABASE_ANON_KEY`; never a service-role key. RLS, rather than hiding this public key, provides the database permissions.

Scores and XP remain client-reported, suitable for a personal project rather than a competitive public leaderboard.

## Reading and saved vocabulary

Story position and completion are saved per account, story and reading language. The library shows **Continue reading** or **Completed**; Today and Progress link to recent reading and speaking. **Finish story** awards 15 XP for the first completion in that language. Earlier untracked reading cannot be reconstructed. The existing account-scoped offline queue retains progress updates and completions for retry, while migration 008 makes server recording atomic and idempotent. Reading position never moves backward when older device updates arrive.

Story and speaking collections enter daily review automatically unless the learner has explicitly switched the collection off. The existing daily new-word limit still applies; **Saved words** is the direct route to practise them now. Saving keeps source sentences and separates accepted translations from explanatory notes. Translation drills accept curated alternatives such as “gärna / okej”; dictation still requires the dictated wording and accents are still checked. Grammar notes such as “bestämd artikel” save the full sentence for context instead of asking the learner to translate the note.

Migration `008_learning_activity.sql` was applied to the existing project on 2026-11-07. It adds optional word metadata, own-account learning progress and `record_learning_activity`, and activates only saved collections with no existing on/off preference. Existing word IDs, schedules and practice records are preserved. `supabase/tests/008_learning_activity.sql` verifies duplicate completion, retries, language separation, stale updates and account isolation inside a rolled-back transaction.

## Word lists, device voices and the Practice page

**Import a list** in a personal collection still takes one Swedish - Spanish pair per line. Lines without a translation, one word or phrase each, now offer **Suggest translations**. Choose whether those words are Swedish or Spanish; it defaults to the language the account is learning. Suggestions are written back into the list as ordinary pairs, and nothing is saved until **Import words**. Read and correct them first: they are AI output, and a word the model is unsure of is left without a suggestion. Leading bullets and numbering from a copied worksheet are ignored. Up to 40 words are sent per request.

`netlify/functions/translate-words.mjs` verifies household sign-in and uses the existing two-cent `translate` reservation with the same model and request/output bounds as an interpreter translation. No migration is needed. Demo mode never calls it. Like the other functions it exists only after a Netlify deploy.

Listening exercises use the device's own voices. For Spanish the app now prefers a Chilean voice, then other Latin American voices, and uses a voice from Spain only when nothing else is installed. **Settings → Sound & voice** names the voice in use on that device and can play a sample. The app cannot install voices; if Settings reports a voice from Spain, add a Latin American Spanish voice in the device's text-to-speech settings.

**Practice** shows a small core (stories, speaking, interpreter, flashcards, writing a translation, saved words) plus any exercise the signed-in learner finished a round of in the last 30 days. The rest sit under **More exercises**, and search and the category tabs still look through all of them. Nothing is removed or locked, and each account sees its own list. If the history cannot be loaded and no earlier list is stored on the device, every exercise is shown.

Automated checks cover voice ranking, list parsing, the suggestion server with mocked account, allowance and OpenAI responses, and browser runs with fictional demo data and mocked servers. No real OpenAI translation request, real account or physical phone was used; suggestion quality and the voices actually installed on each phone are a human check.
