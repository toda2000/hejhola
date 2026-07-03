# HejHola

A Swedish-Spanish language learning PWA for two. One shared word bank, two profiles learning in opposite directions, minigames on top of a spaced repetition engine.

Full PRD lives in the Tobias-OS vault at `projects/hejhola/prd.md`.

## Stack

- React + Vite + TypeScript, Tailwind CSS v4
- Supabase: auth, Postgres with row-level security, called directly from the client
- Netlify: static hosting, SPA redirect via `netlify.toml`

## One-time setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. SQL Editor: run the files in `supabase/migrations/` in order (001, 002, ...), then the seed files: `seed.sql`, `seed_level2.sql`, `seed_level3.sql`, `seed_examples.sql`, `seed_examples2.sql`, `seed_chilean.sql`. All seeds are idempotent.
3. Authentication -> Users: create the two accounts (email + password). Signup is not exposed in the app.
4. Authentication -> Sign In / Up: disable "Allow new users to sign up" (only the two dashboard-created accounts should exist).
5. Project Settings -> API: copy the URL and anon key.

### 2. Local dev

```bash
cp .env.example .env   # paste in URL + anon key
npm install
npm run dev
```

### 3. Netlify

1. Push this repo to GitHub and import it in Netlify (build command and publish dir come from `netlify.toml`).
2. Site settings -> Environment variables: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Deploy. Done.

## Notes

- The Spanish is Chilean where dialects diverge (el auto, la palta, la frutilla, el computador) via `seed_chilean.sql`, and the Spanish boss scenarios are set in Chile (the feria, marraqueta, completos, pesos). Word rows are editable in-app when the household's native speaker disagrees.
- First login walks each user through onboarding: name, target language, and all Level 1 packs activated.
- New words are capped at 10 per day per user; due reviews always come first.

## Roadmap

M1 (done): auth, profiles, seed packs, flashcards + SRS.
M2 (done): quiz games (multiple choice, type it, fill-in-the-blank), XP, levels, streaks, custom words, personal + shared packs, Level 2 packs with unlock gating.
M3 (done): couple scoreboard, weekly duel (same 20 words, 3 games, one try each), arcade games (memory match, scramble, blitz, falling words, hangman).
M4 (done): listening games (hear-and-pick, dictation) on browser TTS, installable PWA, offline play with background-synced results, flashcard audio.

Post-M4 play-test batch: sounds + mascots (pickable), always-playable quiz games, tiers unlocked, daily duel, tricky-words drill, starred words, progress page, paste-in word import, confetti and streak celebrations.

PWA notes: install and offline require HTTPS (Netlify or localhost). Listening games appear only when the browser has a voice for your target language; quality varies by device.
