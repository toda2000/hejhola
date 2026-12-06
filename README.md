# HejHola

[![CI](https://github.com/toda2000/hejhola/actions/workflows/ci.yml/badge.svg)](https://github.com/toda2000/hejhola/actions/workflows/ci.yml)

A Swedish–Spanish language studio for two people learning in opposite directions: a Swedish speaker learning Chilean Spanish and a Spanish speaker learning Swedish. A shared word collection, short recall exercises, illustrated stories and spoken conversations sit on top of a spaced repetition schedule.

**[Open the demo](https://hejhola.netlify.app/?demo=es)** as a Spanish learner, or [as a Swedish learner](https://hejhola.netlify.app/?demo=sv).

The demo needs no account. Luca and Alma are fictional profiles, their sample activity is generated in the browser, and nothing is sent to the production database. Paid voice features never start in demo mode.

![Today screen with a recommended story](docs/screenshots/today.webp)

<p>
  <img src="docs/screenshots/practice.webp" alt="Practice page listing exercises by category" width="49%">
  <img src="docs/screenshots/stories.webp" alt="Story library with illustrated covers" width="49%">
</p>

## What it does

- **Daily review.** Spaced repetition decides what is due. Due reviews come first, with up to ten new words a day.
- **Exercises.** Flashcards, typed translation, dictation, listening, sentence building and arcade-style games all draw on the same word schedule.
- **Illustrated stories.** Short stories in both languages. Tap a word or sentence for its translation and save it for review.
- **Speaking practice.** Live voice conversations over WebRTC: free conversation, or a guided scenario at a bakery, café or market. Afterwards a recap gives one success and up to two corrections, with a one-minute retry.
- **Live Interpreter.** Two people talk across a phone lying flat. Each half of the screen shows translated captions facing its reader.
- **Together.** The two accounts share collections, a scoreboard and a weekly duel.
- **Offline.** An installable PWA. Practice is saved on the device first and synced when the connection returns.

## How it is built

| Part | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Zustand, React Router, `vite-plugin-pwa` |
| Data | Supabase Auth and PostgreSQL, with row-level security on every table and SQL migrations in `supabase/migrations` |
| Server | Netlify Functions for the AI features: voice, interpreter, recap and word translation |
| AI | OpenAI Realtime for voice, live transcription for the interpreter, GPT-4.1 for recaps and GPT-4.1 mini for translations |
| Checks | Unit tests on the Node test runner, transactional SQL tests, browser checks through Chrome |

The OpenAI key stays on the server. The browser only holds the public Supabase key; database permissions come from row-level security.

## Worth reading in the code

- **Offline practice queue**: `src/lib/outbox.ts`, `writes.ts` and `read-cache.ts`. Practice events are persisted before they are sent, in an account-specific queue, and retried on reconnect. One account's queued events are never replayed as another user.
- **Idempotent writes**: `supabase/migrations/007_reliable_practice.sql`. `record_practice` saves a review and its schedule atomically. Event IDs make retries safe, and an older update cannot overwrite a newer one.
- **Shared AI allowance**: `netlify/lib/ai-controls.mjs`, `netlify/lib/voice-guard.mjs` and `supabase/migrations/20261110180758_speaking_budget.sql`. Both accounts share a daily reservation allowance. Admission is serialized in PostgreSQL, and a background watchdog ends a call at its deadline or when usage approaches the reservation.
- **Scheduling**: `src/lib/srs.ts` and `queue.ts`.

## Run locally

Use Node 22.18 or later.

```sh
npm install
cp .env.example .env
# Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for household sign-in.
npm run dev
```

The demo works without Supabase configuration. Open `http://localhost:5173/?demo=es` or `?demo=sv`. Demo practice, words and preferences use separate browser storage; the demo does not create a Supabase client or send data to production. Choose Sign out to leave the demo, or open `?demo=off`.

`npm run demo:generate` rebuilds the demo word corpus from the public SQL seed files. It never reads account data. Clear the `hejhola-demo-data-v1` browser storage entry to reset sample progress after updating the corpus.

Live voice needs the Netlify Functions, so run `netlify dev` instead of `npm run dev` for that. See [speaking and interpreter setup](docs/speaking-and-interpreter.md).

## Checks

```sh
npm test
npm run lint
npm run build
npm run test:browser
```

GitHub Actions runs the linter, the unit tests and the build on every push to `main` and on every pull request.

Unit tests cover answer matching, accents, sentence alternatives, review intervals, history pagination, streak rules and queue failure/reload/account isolation. The browser check and the voice regression checks are described in [checks and testing](docs/testing.md).

## Files to start with

- `src/components/AppLayout.tsx`, `src/studio.css`: navigation, responsive layout and visual system.
- `src/pages/Home.tsx`, `Practice.tsx`, `PackDetail.tsx`: daily practice, exercise discovery and editable collections.
- `src/games/common.tsx`, `TypingExercise.tsx`: shared round logic, errors and written-answer feedback.
- `src/lib/srs.ts`, `queue.ts`, `game.ts`: scheduling and practice recording.
- `src/lib/outbox.ts`, `writes.ts`, `read-cache.ts`: persistence, synchronization and account-scoped offline reads.
- `src/lib/demo.ts`, `scripts/generate-demo.cjs`: fictional demo adapter and public corpus generation.

Netlify deployment uses `netlify.toml`, with `npm run build` and `dist`. Configure the two public Vite environment values in Netlify. Local edits and running tests do not publish the app; pushing the connected repository may trigger its existing Netlify deployment.

## More documentation

- [Learning rules, data and offline use](docs/learning-and-data.md): scheduling, scoring, storage, offline behaviour and database setup.
- [Speaking practice, AI allowance and Live Interpreter](docs/speaking-and-interpreter.md): voice setup, the daily allowance and how calls are stopped.
- [Checks and testing](docs/testing.md): what the automated and manual checks cover.
- [DESIGN.md](DESIGN.md) and [PRODUCT.md](PRODUCT.md): the visual system and product notes.

## Scope and limits

- Built for one household. Signup is disabled and the two accounts are created privately; this is not a general multi-household service.
- The UI is in English so both learners share the same navigation.
- Scores and XP are client-reported, suitable for a personal project rather than a competitive public leaderboard.
- The daily AI allowance is a reservation system, not a guaranteed OpenAI billing cap.
- The Chilean corpus and dialogue explanations should still be reviewed by a native speaker.

## Design and credits

The daily trail recommends review, recall, listening and sentence practice. Every skill remains open; the trail does not represent locked course units or completed lessons. Review counts, streaks and XP come from the existing schedule and session history.

The visual direction draws on [Duolingo's guided learning path](https://blog.duolingo.com/new-duolingo-home-screen-design/) and [consistent core tabs](https://blog.duolingo.com/core-tabs-redesign/), [Babbel's review approach](https://www.babbel.com/spaced-repetition-language-learning) and [Busuu's vocabulary review](https://help.busuu.com/hc/en-us/articles/16941990776593-How-can-I-review-my-vocabulary), researched on 2026-09-30. HejHola uses its own mascot characters, word content and colours. Rounded type, raised controls, visible goals and deliberate correction screens carry through the app.

Nunito is served locally under the SIL Open Font License in `public/fonts/OFL-Nunito.txt` and included in the offline application cache. Demo pages make no external font requests.

The story illustrations were generated with an image model. The prompts are recorded in `docs/new-story-art.json` and `docs/everyday-story-art.json`.

Copyright © 2026 Tobias. All rights reserved.
