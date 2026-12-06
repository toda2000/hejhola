# Speaking practice, AI allowance and Live Interpreter

Setup and behaviour of the voice features, the shared daily AI allowance, and the interpreter. Moved here from the README; the wording is unchanged.

## Practice speaking

Use the existing private household project and keep public signup disabled. In addition to the two public Supabase values, set `OPENAI_API_KEY` in the ignored local `.env` or in Netlify’s server environment. The two Supabase values must also be available to Functions. Use a key with Realtime and input transcription access. Never prefix the OpenAI key with `VITE_`. Apply migration 008 before publishing the learning-progress version; do not re-seed an existing project.

For live voice locally, run `netlify dev` from this directory with the Netlify CLI installed. Open its proxy URL (normally `http://localhost:8888`). Plain `npm run dev` serves the UI and offline demo. On a phone use the HTTPS Netlify site with the function deployed. Microphones need HTTPS or localhost.

Speaking practice follows the account's learning language automatically. On Today or Practice choose **Practice speaking**, pick **Free conversation**, **At the bakery**, **At the café** or **At the market**, then **Start conversation** and allow the microphone. OpenAI Realtime plays the partner and hears your reply.

**Free conversation** follows whatever topic you choose in Swedish or Chilean Spanish. The partner asks what you want to talk about, responds to your actual replies and follows topic changes. Help in your native language and slower-speech requests work as in the scenarios. Free conversation has a ten-minute limit; the guided scenarios remain three minutes. You can end either at any time. “Free” means no fixed scenario; voice still uses the configured OpenAI API credits. After ending a free conversation, select a sentence from the actual transcript, translate or add its meaning, and save it for practice. Selecting another sentence clears the previous translation so unrelated wording cannot be saved as its meaning. Full conversations are not stored; only saved phrases and completion progress are retained.

For Spanish learners the scenarios take place in Chile. At the bakery, try “Quiero cuatro… how do you say bread rolls?”, repeat the order, ask “Kan du säga det igen?” and then “Más lento, por favor”. At the café try “Quiero un café con leche, para llevar”; at the market try “Quisiera medio kilo de paltas para mañana”.

For Swedish learners the scenarios take place in Sweden, with frallor, fika and prices in kronor. Try “Jag vill ha två frallor, tack”, “Kan jag få en kaffe med mjölk?” or “Jag vill ha ett kilo äpplen”. Ask for help in Spanish or English; the partner explains briefly, models the Swedish phrase and waits for another attempt. Say “Prata långsammare, tack” to slow down.

Check the partner waits for your retry, remembers the order and slows down. End the session, check the phrase and its meaning, and choose **Save phrase**. **Translate to Swedish/Spanish** can suggest a cue using API credits; it remains editable. A Swedish learner's actual Swedish phrase is saved with its Spanish meaning, and a Spanish learner's phrase with its Swedish meaning. Open **Words → My packs → Speaking practice** to find it after reloading, or **Practice → Saved words** to practise it. Completion and XP record the language used. No additional database migration or account setup is required for Swedish speaking.

Only starting a signed-in call connects to OpenAI voice. The browser releases the microphone and WebRTC connection on End, timeout, navigation or when the page is hidden. HejHola keeps completed captions in memory during the exercise. Saving adds the selected phrase to a personal collection and stars it. A custom line may need a Swedish cue. If saving fails, keep the recap open and retry. A session with at least one completed learner turn and one played partner turn earns 15 XP, once per session. Opening a scenario, failed connections and listening without answering earn none. Demo mode never opens a paid session.

The server validates the Supabase access token and sends the offer and selected scenario instructions to OpenAI. The scenario is validated against the shared list in `src/content/speaking-scenarios.ts`. Audio travels over WebRTC. See the [official OpenAI WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc).

## Speaking recap, retry and shared AI allowance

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

## Live Interpreter

From Today or Practice, open **Live Interpreter**, choose the language each person reads, and tap **Start conversation**. Lay the phone flat with the top edge toward your partner. By default, Spanish captions face the person across the table and Swedish captions face you. Each half keeps its latest incoming translation visible with the original underneath. Either person can speak again after a pause or end the conversation using the button facing them. Ending releases the mic immediately while the last caption finishes. In review, **Caption timing** shows the delay from detected speech to the first translated text for each turn.

The same private server settings and Netlify Dev startup as the speaking partner are required. The function verifies household authentication, creates one multilingual transcription call through a server-mediated SDP exchange and translates partial and final phrases with recent conversation context. The permanent key needs access to `gpt-live-transcribe` and `gpt-4.1-mini`. PCM audio and transcript events use a WebRTC data channel with the existing local pause detection; no reusable OpenAI credential is sent to the browser. Both the client and a Netlify background watchdog stop listening after ten minutes. See [Realtime transcription](https://developers.openai.com/api/docs/guides/realtime-transcription).

Use the selector underneath a finished caption to save the whole phrase or one word. Swedish–Spanish pairs go to **Speaking practice** and **Saved words**. Other combinations use the account's **Practice on this device** list in the interpreter, where tapping the original reveals the translation. The conversation itself lasts until you leave or choose **New conversation**. Only explicitly saved items are kept by HejHola.
