# Story journeys

## Direction contract

THESIS: Today invites the learner into one illustrated scene, then connects reading to speaking. The approved change replaces the feature-menu/daily-trail opening, retaining vocabulary and account behaviour.

OWN-WORLD: Extend HejHola's existing teal-green controls, white app shell and warm painted story art. Serif story titles belong to the established reader; navigation and controls retain the app's sans-serif. No new or regenerated character artwork.

STORY: Read with free translations, join an AI character after the ending, keep an actual phrase. The character waits for the learner rather than testing comprehension. All fourteen stories work in Swedish and Chilean Spanish.

FIRST VIEWPORT: Greeting, story headline and difficulty selector, then a large existing scene beside its invitation and primary Start/Continue action. On phones the artwork sits above the invitation. Read/Join/Keep describe the path below; ordinary practice remains accessible. Signature interaction: the story's last illustrated scene becomes the doorway to talking with its character. No decorative animation; retain visible stable content and native navigation.

FORM: Code-led extension of an established learning app, approved directly in conversation. Illustrated invitation with conventional links, buttons, reading and speaking controls. No new identity selection needed.

FINISH: Review desktop and phone renders, test rotation/resume and the reader-to-voice-to-vocabulary path, document the actual implementation and its limitations. Artwork is reused verbatim from the existing story library.

## Behaviour and persistence

- New recommendations rotate by local calendar day within the chosen difficulty, preferring unread stories, then stories without a finished character conversation. Once the pool is completed it rotates again.
- A started journey stays selected across refresh and days until its character conversation finishes. Choose another story overrides it. The current choice and difficulty are stored per account and language on that browser. Existing unfinished reading can resume from synced progress on another device; the explicit current-journey selection itself is device-local.
- Reading positions and completed story/conversation activity use the existing synced learning progress and offline outbox. No schema migration or data reset.
- `story-<id>` is the speaking activity/voice scenario ID. Each character has explicit story facts, a greeting in each language, and beginner-friendly support instructions.
- The voice server allowlists these IDs and verifies household authentication. Reading and discovery never start paid sessions.
- Phrase recap uses actual completed transcript sentences, with the existing translation, editable meaning, save and starred review path. Completed conversations show an illustrated keepsake; existing Progress shows the activity after leaving.

## Manual device check

Choose a language in Settings. On Today choose a reading level and Start this story. Read with a free translation, leave midway and check Continue. Finish, tap Talk to the character, then Start conversation. Say something about the scene, ask for a missing word in your native language, and ask for slower speech. End, choose and save a phrase, then find it in Words / starred practice. Return to Today for a different story. Repeat in the other language.

Automated browser tests use simulated speech events; a live provider check with typed learner turns does not establish real-phone speech recognition or natural-pause quality.

## Finish review

The independent finish review returned ship with no material fixes. The final validation run passed 36 unit tests, the production build, learning regressions, and desktop/mobile browser checks of Today in both languages. Lint reported only existing Fast Refresh warnings. Simulated WebRTC journeys covered Tomas and Dani, transcript phrase saving/reloading/review, and microphone cleanup. Live OpenAI checks in Swedish and Spanish produced spoken replies to typed learner turns and native-language help; they did not validate a real phone microphone or natural speech pauses. The public build was checked for exposure of the permanent API key and none was found.

`DESIGN.md` and `.impeccable/design.json` record the existing visual system and extracted component previews. The original eight stories reused existing artwork. The three-story expansion below adds its own matching artwork. Real-phone voice validation remains the manual check above.


## Three-story expansion

This expansion brought the library to eleven stories in each language: six Easy and five A little harder. The new stories appear first within their difficulty group and participate in daily rotation, without changing existing story IDs or saved progress.

| Story | Level | Conversation partner |
|---|---|---|
| En plats i skuggan / Un lugar a la sombra | Easy | Camila, sharing a picnic after finding a shady spot |
| Den röda draken / El volantín rojo | Easy | Nico, after handing over the kite string |
| Grannens växt / La planta de la vecina | A little harder | Rosa, after returning to find her plant in flower |

Each has Swedish/Spanish sentence pairs, contextual word and expression glosses, one cover and two illustrations. Character faces, hair and clothing are matched to that story's cover. Free lookups and saved-word review use the existing curated vocabulary flow. Rotation difficulty now comes from the story record rather than a second hardcoded list.

The asset prompts and reference chain are recorded in `docs/new-story-art.json`. Images were generated with the built-in image tool, then resized and encoded to WebP for the app. Existing artwork was not replaced.

Validation includes all three new story readers in both languages, paid-call gating, word and sentence saves, character handoffs, and simulated WebRTC conversation/end/phrase-save checks. Live OpenAI checks used typed learner turns with spoken character output for all six new character/language combinations. The first picnic check produced an incorrect Swedish apple article; the story's instructions gained curated noun/adjective examples, and a targeted live recheck returned “två gröna äpplen” correctly. This is not a guarantee of error-free generated dialogue. Real phone microphone recognition was not tested in this content update.

## Everyday stories — 11 November 2026

Three more paired stories bring the library to fourteen per language: eight Easy and six A little harder.

| Story | Level | Conversation partner |
|---|---|---|
| Fel tårta / La torta equivocada | Easy | Valentina, planning what to bring after collecting the correct cake |
| En bok för resan / Un libro para el viaje | Easy | Elena, reading outside a bookshop before tomorrow's journey |
| Radion som fick liv igen / La radio volvió a sonar | A little harder | Esteban, remembering music after his old radio starts working |

Each has curated Swedish/Spanish word and expression lookups, full-sentence translations, a cover and one ending illustration. Reading and lookups require no paid API call. Saved phrases, progress, difficulty selection and daily rotation reuse the existing flows; no database migration or changes to existing story IDs are needed.

Built-in image generation produced the six assets. Each scene references its own cover for character continuity. The files live under `public/story-art/wrong-cake`, `journey-book` and `repaired-radio`; full prompts and source/reference filenames are in `docs/everyday-story-art.json`. WebP delivery assets total about 905 KiB.

The browser check covers the six most recently added readers in both languages, including image loading, word/sentence lookup, save/reload, completion and character handoff. These checks use fictional demo data and block paid calls. Unit checks cover every story's bilingual content, artwork, rotation and voice scenario mapping. Actual phone microphone conversations with the three new characters remain a manual check.
