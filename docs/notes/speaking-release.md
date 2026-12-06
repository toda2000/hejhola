# Speaking recap and spending controls — 2026-11-10

## Delivered

- Transcript-grounded communication success and up to two clear corrections, with Swedish/Spanish explanations and no pronunciation scoring.
- Signed account/language-bound one-minute spoken retries; wake lock and microphone/session cleanup.
- Up to three phrases from the learner's own active Speaking practice collection, with an opt-out.
- A private, atomic $2/day shared household reservation ledger, separate from CV Analyzer. Membership is the two existing profiles; new sign-ups receive no AI access automatically.
- Authenticated server hangup and an independent Netlify background watchdog for both speaking and interpreter calls. Interpreter uses one PCM data channel, not reusable ephemeral credentials.

## Verification

- Build passed. Lint passed with seven pre-existing Fast Refresh warnings.
- 49 unit tests passed, including exact learner quotes, uncertain corrections, expired/tampered/cross-account/cross-language tickets, budget denial before provider calls, account-owned phrase selection, watchdog startup failure, deadline/disconnection cleanup, and trusted callback routing.
- Disposable PostgreSQL: 125 simultaneous reservations admit exactly $2 across two users; UTC rollover, fixed operation prices, role isolation, missing settings, throttling and forged watchdog state rejection passed.
- Chrome at 390 px: complete Spanish and Swedish speaking flows passed with fictional accounts and loopback WebRTC. Recap, spoken retry, denied microphone, connection recovery, End/timeout/navigation cleanup, phrase translation, saving and finding phrases after reload passed. Spanish also passed at 1440 px. The UI was visually inspected using captured test-data screenshots.
- Interpreter at 412 px: synthetic audio frames and simulated transcript/translation events exercised a hesitation, natural pauses, a language switch and two successive Swedish turns. One mic/stream remained open; End closed it, captions stayed readable, and whole phrases/individual words saved correctly. Simulated partial-caption timings of 0.58–0.78 seconds are regression evidence only, not measured provider latency.
- Real GPT-4.1: revised prompt matched expected correction presence in 8/8 synthetic examples, including help requests, valid Swedish/Chilean usage, tense errors and embedded instructions. The inspected corrections preserved meaning. This run's estimated cost was $0.01112. It is a small smoke test, not a general accuracy claim or controlled comparison with the earlier mini-model run.
- Real OpenAI transcription: a freshly synthesized fixed Spanish example produced the exact transcript “¿A qué hora nos juntamos mañana?” through the new data channel. A sideband connection received deltas; explicit hangup returned 200.
- Netlify failure path: a signed, quiet test call with intentionally invalid database authorization was closed by the deployed background worker, confirmed by its real browser data channel closing.
- Final preview `6af3701a758cbbd59c697bb4`: user signed in; bakery played “¡Hola! ¿Qué te doy?” and reached mic-listening state. Database watchdog state was 2 (ready), then 3 after End. Interpreter reached mic-on state with watchdog state 2, then Stop returned to mic-off review. No live captions were generated in that quiet interpreter UI check.
- Supabase: applied only the new reviewed speaking-budget migration to `payvwnjxolprgeolrjix`. Before/after counts remained 468 words, 230 review states, 1,003 review records and two profiles. No old migrations were replayed. Existing progress was visible after sign-in.

## Deployment findings fixed

Netlify can inject an AI Gateway credential when a preview has no explicit OpenAI key. It is not valid against the direct OpenAI endpoints and cannot verify tickets signed with the production key. Temporary explicit preview access was approved by the user for testing. The callback now uses trusted runtime `context.deploy.id` and `context.site.name`; the runtime `URL` points at production and `DEPLOY_URL` is build-only. An account cannot forge watchdog readiness because each reservation has a server-held random capability. The temporary diagnostic endpoint was removed before the final preview.

## Production verification

Published to https://hejhola.netlify.app (production deploy `6af3719d5cc93489bfe14d47`). Production watchdog failure cleanup closed a real quiet provider connection. Desktop/mobile demo journeys passed in both languages; all 22 story-speaking routes require sign-in. The build was scanned for the permanent key, with no match. After End/Stop, the database showed zero running guards and unchanged words/progress counts. Temporary preview key access and the two credential-bearing test previews were removed; the production key setting was verified unchanged. No temporary diagnostic endpoint remains.

## Remaining limits

The $2 ledger caps reservations, not guaranteed OpenAI billing. Usage arrives after responses; input transcription has separate charges; in-flight work, provider pricing, worker failures, network failures and delayed/failed hangup can change actual charges. A modified direct Realtime client is not an adversarial billing boundary. Permanent credentials remain server-side, but provider-project isolation from other applications requires a dedicated OpenAI project/key. No CV Analyzer configuration or ledger was changed.

Reservations are not refunded for short or failed sessions. Verification reserved $1.75 today ($0.75 rejected preview start, $0.75 successful bakery, $0.25 interpreter); this is not an estimate of the provider bill. The allowance resets at midnight UTC. Recaps reserve $0.06 with a 20 KB UTF-8 request and 1,200 output-token bound; translation reserves $0.02 with a 35 KB request and 2,000 output-token bound.

Natural microphone recognition, conversational pacing and live caption latency on a physical phone remain a human test. Retry UI was tested with loopback audio; real model corrections used synthetic text. Ten-minute termination was checked with timers/unit tests, not a ten-minute paid live call. Failed provider requests and abrupt infrastructure outages cannot be treated as proof of zero cost.

The security advisor's RLS-without-policy notices on `ai_private` are intentional deny-by-default tables accessed only through narrow definer functions. Authenticated definer-function notices for the new RPCs are expected and reviewed. Pre-existing notices about `handle_new_user` execution and disabled leaked-password protection remain outside this change: https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable and https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection.

## Device check

1. Refresh HejHola and choose a Spanish or Swedish speaking scenario. Confirm your saved phrases and try the opt-out.
2. Say a short sentence with a deliberate tense error, end, and choose Get my recap. Check the quote is yours; try the one-minute spoken retry.
3. Save a useful phrase, reopen Speaking practice/Saved words, and start another conversation with reuse enabled.
4. In Interpreter, alternate Swedish/Spanish, hesitate mid-sentence, then have the same person speak twice. Check partial captions, tap-to-dismiss and Stop; save one phrase and one word. Compare Caption timing with what actually felt readable.

Sources: https://developers.openai.com/api/docs/guides/realtime-transcription ; https://developers.openai.com/api/docs/pricing ; https://docs.netlify.com/build/functions/api/ ; https://docs.netlify.com/build/functions/environment-variables/ ; https://docs.netlify.com/build/functions/background-functions/
