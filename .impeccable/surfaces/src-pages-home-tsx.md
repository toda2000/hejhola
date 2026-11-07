---
version: 1
slug: "src-pages-home-tsx"
primary_target: "src/pages/Home.tsx"
related_targets: ["src/components/StoryJourney.tsx","src/pages/Stories.tsx","src/pages/Speaking.tsx"]
---

# Story journeys

## Direction contract

THESIS: Today invites the learner into one illustrated scene, then connects reading to speaking. The approved change replaces the feature-menu/daily-trail opening, retaining vocabulary and account behaviour.

OWN-WORLD: Extend HejHola's existing teal-green controls, white app shell and warm painted story art. Serif story titles belong to the established reader; navigation and controls retain the app's sans-serif. No new or regenerated character artwork.

STORY: Read with free translations, join an AI character after the ending, keep an actual phrase. The character waits for the learner rather than testing comprehension. All eleven stories work in Swedish and Chilean Spanish.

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
