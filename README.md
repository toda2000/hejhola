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

The UI is in English so both household learners share the same navigation. The listening games use device voices. Live speaking uses OpenAI. Pronunciation quality needs checking on the actual device. The Chilean corpus and dialogue explanations should still be reviewed by a native speaker.

## Data, saving and offline use

The app uses React, TypeScript, Vite, Tailwind and Supabase Auth/Postgres. Household signup stays disabled: accounts are created privately in the Supabase dashboard. Existing RLS policies allow the two signed-in household members to share profiles, sessions and shared collections; this is not a general multi-household service.

Practice events are persisted before being sent, in an account-specific queue within browser storage. The status indicator distinguishes a synced result from practice waiting on the device. Reopening the app, reconnecting, returning to the tab or pressing Retry attempts synchronization. An account’s queued events are never replayed as another user. Signing out clears that account’s read cache; pending practice stays on the device for the same account to resume later. Do not clear browser storage while practice is pending.

The PWA caches the application shell. Successful reads are cached per account for up to fourteen days and can be used when the browser reports offline. Previously visited content can therefore be practised offline while a local session remains available. First login and content that has never been loaded require a connection. Collection edits, settings and duel scores require successful server writes. Duel-score retry keeps the current round in the open tab; it is not part of the durable practice queue. Boss conversation completion badges remain on that device.

If browser storage is unavailable or full, the app warns the learner to keep the tab open. Clearing storage or losing that tab can lose practice that has not reached the server. Account tokens are managed by the Supabase SDK; the application read cache and practice queue do not contain authorization headers.

### Required database update before release

Apply `supabase/migrations/007_reliable_practice.sql` to the existing project **before publishing this version**. It adds `record_practice`, which atomically saves a review and its schedule, or a completed session. Event IDs make retries idempotent, and older schedule updates cannot overwrite newer ones. The function uses the caller’s existing RLS permissions.

The app can run against the previous schema through a compatibility path. That path retains failed writes and shows their status, but cannot guarantee exactly-once logs if the server commits a write and its response is lost. Migration 007 removes that ambiguity. Migration 007 was applied and verified on the existing HejHola project on 2026-09-29 UTC (2026-09-30 in Sweden), with Supabase migration version `20260929225128`. See `supabase/MIGRATION_007_RESULT.md` for the execution record and `supabase/tests/007_reliable_practice.sql` for repeatable transactional checks. Builds and demos never apply SQL migrations.

For a new Supabase project, run migrations 001–008 in order, then `seed.sql`, `seed_level2.sql`, `seed_level3.sql`, `seed_examples.sql`, `seed_examples2.sql` and `seed_chilean.sql`. Create the two household accounts in Authentication → Users and disable public signup. Use only a public publishable/anon key in `VITE_SUPABASE_ANON_KEY`; never a service-role key. RLS, rather than hiding this public key, provides the database permissions.

Scores and XP remain client-reported, suitable for a personal project rather than a competitive public leaderboard.

### Practice speaking

Use the existing private household project and keep public signup disabled. In addition to the two public Supabase values, set `OPENAI_API_KEY` in the ignored local `.env` or in Netlify’s server environment. The two Supabase values must also be available to Functions. Use a key with Realtime and input transcription access. Never prefix the OpenAI key with `VITE_`. Apply migration 008 before publishing the learning-progress version; do not re-seed an existing project.

For live voice locally, run `netlify dev` from this directory with the Netlify CLI installed. Open its proxy URL (normally `http://localhost:8888`). Plain `npm run dev` serves the UI and offline demo. On a phone use the HTTPS Netlify site with the function deployed. Microphones need HTTPS or localhost.

Speaking practice follows the account's learning language automatically. On Today or Practice choose **Practice speaking**, pick **Free conversation**, **At the bakery**, **At the café** or **At the market**, then **Start conversation** and allow the microphone. OpenAI Realtime plays the partner and hears your reply.

**Free conversation** follows whatever topic you choose in Swedish or Chilean Spanish. The partner asks what you want to talk about, responds to your actual replies and follows topic changes. Help in your native language and slower-speech requests work as in the scenarios. Free conversation has a ten-minute limit; the guided scenarios remain three minutes. You can end either at any time. “Free” means no fixed scenario; voice still uses the configured OpenAI API credits. After ending a free conversation, select a sentence from the actual transcript, translate or add its meaning, and save it for practice. Selecting another sentence clears the previous translation so unrelated wording cannot be saved as its meaning. Full conversations are not stored; only saved phrases and completion progress are retained.

For Spanish learners the scenarios take place in Chile. At the bakery, try “Quiero cuatro… how do you say bread rolls?”, repeat the order, ask “Kan du säga det igen?” and then “Más lento, por favor”. At the café try “Quiero un café con leche, para llevar”; at the market try “Quisiera medio kilo de paltas para mañana”.

For Swedish learners the scenarios take place in Sweden, with frallor, fika and prices in kronor. Try “Jag vill ha två frallor, tack”, “Kan jag få en kaffe med mjölk?” or “Jag vill ha ett kilo äpplen”. Ask for help in Spanish or English; the partner explains briefly, models the Swedish phrase and waits for another attempt. Say “Prata långsammare, tack” to slow down.

Check the partner waits for your retry, remembers the order and slows down. End the session, check the phrase and its meaning, and choose **Save phrase**. **Translate to Swedish/Spanish** can suggest a cue using API credits; it remains editable. A Swedish learner's actual Swedish phrase is saved with its Spanish meaning, and a Spanish learner's phrase with its Swedish meaning. Open **Words → My packs → Speaking practice** to find it after reloading, or **Practice → Saved words** to practise it. Completion and XP record the language used. No additional database migration or account setup is required for Swedish speaking.

Only starting a signed-in call connects to OpenAI voice. The browser releases the microphone and WebRTC connection on End, timeout, navigation or when the page is hidden. HejHola keeps completed captions in memory during the exercise. Saving adds the selected phrase to a personal collection and stars it. A custom line may need a Swedish cue. If saving fails, keep the recap open and retry. A session with at least one completed learner turn and one played partner turn earns 15 XP, once per session. Opening a scenario, failed connections and listening without answering earn none. Demo mode never opens a paid session.

The server validates the Supabase access token and sends the offer and selected scenario instructions to OpenAI. The scenario is validated against the shared list in `src/content/speaking-scenarios.ts`. Audio travels over WebRTC. See the [official OpenAI WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc).

### Speaking recap, retry and shared AI allowance

After a conversation, choose **Get my recap** for one communication success and up to two clear corrections. Feedback is transcript-based and can inherit recognition mistakes; it is not a pronunciation score. Explanations are in Swedish when practising Spanish and Spanish when practising Swedish. Uncertain corrections are omitted. Quotes are checked against indexed learner turns; partner lines cannot become learner evidence. GPT-4.1 produces the recap, with a 20 KB UTF-8 request bound and 1,200 output-token limit.

**Try saying it again** (or **Say it once more**) opens a one-minute spoken exercise. The partner models the selected phrase, waits for an attempt and responds. Retry tickets are signed, expire after 24 hours and belong to the originating account and language. Retry audio closes on End, navigation or a hidden tab, and requests a screen wake lock.

Before the next conversation, **Bring my saved phrases into this conversation** lists up to three recent phrases from your own active Speaking practice collection. Uncheck it to practise without them. An inactive collection stays inactive. Existing words, review schedules and progress are preserved.

Both existing household accounts share a HejHola-only **$2 daily reservation allowance**, reset at midnight UTC. It does not share CV Analyzer's ledger. Migration `20261110180758_speaking_budget.sql` creates private allowance tables and freezes membership to existing profiles. Apply only this new migration; the earlier local migration history does not match hosted history, so do not run an unrestricted `supabase db push`.

Reservations are conservative and are not refunded when a request fails or ends early:

| Operation | Reservation |
| --- | ---: |
| Three-minute speaking scenario | $0.75 |
| Free conversation, up to ten minutes | $1.50 |
| One-minute retry | $0.25 |
| Interpreter transcription, up to ten minutes | $0.25 |
| Each partial/final phrase or word translation | $0.02 |
| Each speaking recap | $0.06 |

Admission is serialized in PostgreSQL across both accounts and all function instances. Unknown operations, missing configuration, failed account checks and failed reservations block paid requests. The browser cannot change prices, refund reservations, inspect the private ledger, or impersonate another account. Watchdog state changes also require a random per-reservation capability retained only on the server.

Speaking and interpreter startup wait for a Netlify background watchdog to connect to the provider call. If that fails, the server hangs up and returns an error. The watchdog enforces an absolute deadline and stops speaking when conservative response usage approaches its reservation. An authenticated, signed stop endpoint ends the provider call on End/navigation; the watchdog is the fallback when the browser disappears. The callback uses Netlify's trusted `context.deploy.id` and `context.site.name`, so preview calls stay with their preview worker. `URL` points to production even for a preview, and `DEPLOY_URL` is not a runtime variable. Never derive this credential-bearing callback from request headers. Local isolated tests may supply a trusted `DEPLOY_URL` explicitly. Background Functions must be available on the site. Previews require an explicit OpenAI key for their deploy context; Netlify may otherwise inject its own AI Gateway credential, which is not valid for direct OpenAI requests. Plain Vite is suitable for UI tests; live calls need deployed Netlify Functions, including the background worker.

**This is not a guaranteed OpenAI billing cap.** Usage arrives after responses, transcription has separate costs, price changes and in-flight work can affect totals, and provider/network/worker failures can prevent timely hangup. Direct Realtime clients are not an adversarial billing boundary. Keep the OpenAI project dedicated if provider-level isolation from other apps is required, and monitor provider usage. The app's displayed balance is reserved allowance, not actual billed cost. Stories and saved-word practice remain available when the allowance is exhausted.

### Reading and saved vocabulary

Story position and completion are saved per account, story and reading language. The library shows **Continue reading** or **Completed**; Today and Progress link to recent reading and speaking. **Finish story** awards 15 XP for the first completion in that language. Earlier untracked reading cannot be reconstructed. The existing account-scoped offline queue retains progress updates and completions for retry, while migration 008 makes server recording atomic and idempotent. Reading position never moves backward when older device updates arrive.

Story and speaking collections enter daily review automatically unless the learner has explicitly switched the collection off. The existing daily new-word limit still applies; **Saved words** is the direct route to practise them now. Saving keeps source sentences and separates accepted translations from explanatory notes. Translation drills accept curated alternatives such as “gärna / okej”; dictation still requires the dictated wording and accents are still checked. Grammar notes such as “bestämd artikel” save the full sentence for context instead of asking the learner to translate the note.

Migration `008_learning_activity.sql` was applied to the existing project on 2026-11-07. It adds optional word metadata, own-account learning progress and `record_learning_activity`, and activates only saved collections with no existing on/off preference. Existing word IDs, schedules and practice records are preserved. `supabase/tests/008_learning_activity.sql` verifies duplicate completion, retries, language separation, stale updates and account isolation inside a rolled-back transaction.

### Word lists, device voices and the Practice page

**Import a list** in a personal collection still takes one Swedish - Spanish pair per line. Lines without a translation, one word or phrase each, now offer **Suggest translations**. Choose whether those words are Swedish or Spanish; it defaults to the language the account is learning. Suggestions are written back into the list as ordinary pairs, and nothing is saved until **Import words**. Read and correct them first: they are AI output, and a word the model is unsure of is left without a suggestion. Leading bullets and numbering from a copied worksheet are ignored. Up to 40 words are sent per request.

`netlify/functions/translate-words.mjs` verifies household sign-in and uses the existing two-cent `translate` reservation with the same model and request/output bounds as an interpreter translation. No migration is needed. Demo mode never calls it. Like the other functions it exists only after a Netlify deploy.

Listening exercises use the device's own voices. For Spanish the app now prefers a Chilean voice, then other Latin American voices, and uses a voice from Spain only when nothing else is installed. **Settings → Sound & voice** names the voice in use on that device and can play a sample. The app cannot install voices; if Settings reports a voice from Spain, add a Latin American Spanish voice in the device's text-to-speech settings.

**Practice** shows a small core (stories, speaking, interpreter, flashcards, writing a translation, saved words) plus any exercise the signed-in learner finished a round of in the last 30 days. The rest sit under **More exercises**, and search and the category tabs still look through all of them. Nothing is removed or locked, and each account sees its own list. If the history cannot be loaded and no earlier list is stored on the device, every exercise is shown.

Automated checks cover voice ranking, list parsing, the suggestion server with mocked account, allowance and OpenAI responses, and browser runs with fictional demo data and mocked servers. No real OpenAI translation request, real account or physical phone was used; suggestion quality and the voices actually installed on each phone are a human check.

### Live Interpreter

From Today or Practice, open **Live Interpreter**, choose the language each person reads, and tap **Start conversation**. Lay the phone flat with the top edge toward your partner. By default, Spanish captions face the person across the table and Swedish captions face you. Each half keeps its latest incoming translation visible with the original underneath. Either person can speak again after a pause or end the conversation using the button facing them. Ending releases the mic immediately while the last caption finishes. In review, **Caption timing** shows the delay from detected speech to the first translated text for each turn.

The same private server settings and Netlify Dev startup as the speaking partner are required. The function verifies household authentication, creates one multilingual transcription call through a server-mediated SDP exchange and translates partial and final phrases with recent conversation context. The permanent key needs access to `gpt-live-transcribe` and `gpt-4.1-mini`. PCM audio and transcript events use a WebRTC data channel with the existing local pause detection; no reusable OpenAI credential is sent to the browser. Both the client and a Netlify background watchdog stop listening after ten minutes. See [Realtime transcription](https://developers.openai.com/api/docs/guides/realtime-transcription).

Use the selector underneath a finished caption to save the whole phrase or one word. Swedish–Spanish pairs go to **Speaking practice** and **Saved words**. Other combinations use the account's **Practice on this device** list in the interpreter, where tapping the original reveals the translation. The conversation itself lasts until you leave or choose **New conversation**. Only explicitly saved items are kept by HejHola.

## Checks

```sh
npm test
npm run lint
npm run build
npm run test:browser
```

Unit tests cover answer matching, accents, sentence alternatives, review intervals, history pagination, streak rules and queue failure/reload/account isolation. The optional browser check uses an installed Chrome through CDP, with a fresh temporary profile and fictional demo data. On Windows it locates the normal Chrome installation; set `HEJHOLA_CHROME` to another executable path if needed. It checks all main routes, a completed practice round, corrections, word editing/import, preference persistence and widths of 1440, 390 and 320 pixels. Screenshots are written to a temporary folder.

With Playwright and Chrome available, `node scripts/check-learning.cjs`, `node scripts/check-speaking.cjs es` and `node scripts/check-speaking.cjs sv` and `node scripts/check-interpreter.cjs` run the focused reading and voice regression checks. Set `PLAYWRIGHT_MODULE` to an existing Playwright module directory if it is not locally installed. They use fictional demo data or mocked account requests and loopback audio, not production user writes or paid calls. The reading check also accepts a deployed origin as its first argument, always in demo mode.

The local upgrade was also checked with intercepted Supabase requests to simulate failed reads, failed deletes and unsynced rounds. Reading/saved-word browser checks cover accepted alternatives, source context, preserving an explicit collection Off setting, resume after navigation, completion and XP after reload, and both reading languages. Speaking browser checks use loopback WebRTC to cover denied mic access, connection recovery, all four modes in both languages, End/timeout/navigation cleanup, wake lock, recap translation and phrase saving. Free-conversation checks include staying connected past three minutes, automatic closing at ten minutes, selecting arbitrary-topic phrases, recovery from a failed translation and finding saved phrases after reload. Database checks run as an authenticated account inside a rolled-back transaction. Live OpenAI calls have verified opening audio and responses to text learner turns; this does not replace testing microphone recognition or conversational pacing on a real phone.

## Files to start with

- `src/components/AppLayout.tsx`, `src/studio.css`: navigation, responsive layout and visual system.
- `src/pages/Home.tsx`, `Practice.tsx`, `PackDetail.tsx`: daily practice, exercise discovery and editable collections.
- `src/games/common.tsx`, `TypingExercise.tsx`: shared round logic, errors and written-answer feedback.
- `src/lib/srs.ts`, `queue.ts`, `game.ts`: scheduling and practice recording.
- `src/lib/outbox.ts`, `writes.ts`, `read-cache.ts`: persistence, synchronization and account-scoped offline reads.
- `src/lib/demo.ts`, `scripts/generate-demo.cjs`: fictional demo adapter and public corpus generation.

Netlify deployment uses `netlify.toml`, with `npm run build` and `dist`. Configure the two public Vite environment values in Netlify. Local edits and running tests do not publish the app; pushing the connected repository may trigger its existing Netlify deployment.
