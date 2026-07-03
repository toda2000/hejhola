# Build plan: Conversation Boss Fight

Implementation plan for the scenario-practice game. Written 2026-07-03. Read this whole file before writing code.

## Context: what HejHola is

A Swedish-Spanish language learning PWA for two users (a couple). React + Vite + TS, Tailwind v4, Supabase, dark UI (slate-950 background, amber-400 accent, rose-400 secondary accent). Each user has a `target_language` ('sv' or 'es') on their profile; every game renders content for the player's target language.

**Read these files first to absorb the patterns:**

- `src/games/SentenceBuilder.tsx` — closest sibling: content-driven game, no SRS writes
- `src/content/sentences.ts` — how content files are structured
- `src/games/common.tsx` — `useLangs()`, `CenterScreen`, `ResultScreen` (mascot + fanfare built in)
- `src/lib/game.ts` — `finishGame()`, `shuffleArr()`, `COMPLETION_BONUS_XP`
- `src/lib/sound.ts` — `playCorrect()`, `playWrong()`
- `src/pages/Home.tsx` and `src/App.tsx` — how games are listed and routed

**House rules:** match existing code style (no semicolons where absent, single quotes, Tailwind utility classes inline). Comments only for non-obvious constraints. Mobile-first: thumb-sized buttons, bottom-anchored actions. No new dependencies. No database changes — this game needs none.

## The game

Player picks a real-world scenario (café, market...). The NPC "boss" speaks in the player's target language. The player picks the best reply from 3 options. Correct replies advance the conversation and drain the boss's patience bar; wrong replies cost the player one of 3 confidence hearts and show a recovery line. Clear all steps to win. Lose all hearts and the conversation collapses.

## Data model

New file `src/content/scenarios.ts`:

```ts
import type { Language } from '../lib/types'

export interface ScenarioOption {
  text: string          // reply in target language
  correct: boolean
  reaction?: string     // NPC's reaction line (target language). On wrong options this is the recovery line.
}

export interface ScenarioStep {
  npc: string           // NPC line, target language
  npcVariants?: string[] // optional alternates; pick one at random per playthrough
  hint?: string         // English nudge, revealed only when the player taps "Hint"
  options: ScenarioOption[]  // exactly 3 for MVP; 1+ correct; shuffle at render
}

export interface Scenario {
  id: string
  lang: Language
  title: string         // English, e.g. 'The café'
  bossName: string      // e.g. 'Barista Berit'
  setting: string       // one English sentence setting the scene
  steps: ScenarioStep[] // 5-6 steps
}

export const SCENARIOS: Scenario[] = [ ... ]
```

## Mechanics (exact)

- Boss bar: starts at `steps.length`, drops 1 per step cleared. Render as a labeled progress bar at the top ("Barista Berit's patience" is the joke: the bar is the boss's *composure*; when it empties, you've won them over).
- Player: 3 hearts. Wrong answer: lose 1 heart, `playWrong()`, show the wrong option's `reaction` (or the step `hint` if no reaction) for ~2s, then the SAME step re-renders with options re-shuffled. Correct: `playCorrect()`, show reaction if present (~1.2s), advance.
- Hearts at 0: lose screen. Encouraging, not punishing: show "The conversation got away from you" + a "Try again" button (restarts scenario) + "Home". No XP on a loss.
- All steps cleared: win. XP = `steps.length * 2 + COMPLETION_BONUS_XP`, score = number of steps cleared without any mistake. Call `finishGame(userId, 'boss', score, xp, startedAtMs)`. Show `ResultScreen` (it brings mascot + fanfare) with `summary` like "Barista Berit is impressed" and pass a line about perfect steps as children if you like.
- Hint button: small text button under the options, reveals `hint` in English. Using a hint is free in MVP.
- Anti-memorization: shuffle options every render (including retry of same step), pick `npcVariants` randomly.
- NO SRS writes anywhere in this game. XP via `finishGame` only.
- Completion memory: localStorage key `hejhola-boss-cleared-<userId>` holding a JSON array of scenario ids. Cleared scenarios show a checkmark badge in the picker. No Supabase persistence in MVP.

## UI structure

Two views inside one route component `src/games/BossFight.tsx`, route `/games/boss`:

1. **Scenario picker** (default view): list of scenarios for `useLangs().target`, card per scenario: title, bossName, steps count, "Cleared" badge if in localStorage. Same card styling as Home's game list. Back link to `/`.
2. **Fight view**: top bar = Quit link + boss patience bar + 3 hearts (filled/empty). Middle = boss name + NPC line in a speech-bubble-styled card (rounded-2xl, border, generous padding, text-xl). Feedback lines (reaction/hint) render under the bubble in smaller muted text. Bottom = 3 option buttons (full-width, stacked, like MultipleChoice's answer buttons) + the small Hint button.

Boss avatar: a simple circle with the boss's initial (bg-rose-500/20, text-rose-300, font-bold). Do NOT attempt to draw character SVGs.

Register the game: route in `App.tsx`, entry in Home's `GAMES` list: `{ path: '/games/boss', name: 'Boss fight', desc: 'Talk your way through a real situation.' }`.

## Content

Two gold-standard scenarios below are FINAL content — include them verbatim. They define the tone: distractors are grammatical, plausible-sounding, but wrong-in-context (sometimes funny); reactions have personality; hints teach.

### Gold scenario 1 (sv): The café

- id `sv-cafe`, bossName `Barista Berit`, setting: "You walk into a busy café in Sundsvall. Berit has seen everything."
- Steps:
  1. npc "Hej! Vad vill du beställa?" / variants: "Hej hej! Vad får det vara?"
     - ✓ "En kaffe med mjölk, tack." reaction "En kaffe, det fixar vi!"
     - ✗ "Jag bor i Spanien." reaction "Vad trevligt... men vad vill du beställa?"
     - ✗ "Det är måndag idag." reaction "Ja... det är det. Vill du beställa något?"
     - hint: "She's asking what you want to order."
  2. npc "Vill du ha något att äta också?"
     - ✓ "Ja, en kanelbulle, tack." reaction "Bra val, de är nybakade!"
     - ✗ "Nej, jag heter Maria." reaction "Kul att träffas, Maria. Men något att äta?"
     - ✗ "Ja, klockan är tre." reaction "...jag frågade om mat."
     - hint: "She's offering food. Say yes to a cinnamon bun."
  3. npc "Ska du äta här eller ta med?"
     - ✓ "Jag äter här, tack." reaction "Perfekt, sätt dig var du vill."
     - ✗ "Jag tar bussen." reaction "Okej? Men bullen då, här eller ta med?"
     - ✗ "Ja tack." reaction "Det var en antingen-eller-fråga..."
     - hint: "Eat here, or take away?"
  4. npc "Det blir 65 kronor."
     - ✓ "Kan jag betala med kort?" reaction "Självklart, blipp bara."
     - ✗ "Jag är 65 år gammal." reaction "Grattis? Det blir ändå 65 kronor."
     - ✗ "Nej tack." reaction "Du måste nog betala i alla fall..."
     - hint: "Time to pay. Ask if card works."
  5. npc "Här är din kaffe och bulle. Ha en bra dag!"
     - ✓ "Tack, detsamma!" reaction "Vilken artig kund. Kom tillbaka snart!"
     - ✗ "Grattis!" reaction "...tack? Nästa!"
     - ✗ "Välkommen!" reaction "Det är väl jag som ska säga det."
     - hint: "She wished you a nice day. Wish her the same."

### Gold scenario 2 (es): The market stall

- id `es-market`, bossName `Doña Carmen`, setting: "A market stall in Valencia. Doña Carmen has run it for 40 years and suffers no fools."
- Steps:
  1. npc "¡Hola! ¿Qué le pongo?" / variants: "¡Buenos días! ¿Qué va a llevar?"
     - ✓ "Un kilo de tomates, por favor." reaction "¡Marchando! Los mejores tomates del mercado."
     - ✗ "Tengo treinta años." reaction "Enhorabuena, hijo. ¿Pero qué le pongo?"
     - ✗ "Está lloviendo." reaction "¿Sí? Pues aquí no. ¿Qué va a llevar?"
     - hint: "She's asking what to get you."
  2. npc "¿Algo más?"
     - ✓ "Sí, dos aguacates, por favor." reaction "Estos están perfectos para hoy."
     - ✗ "Sí, soy de Suecia." reaction "Muy bien, sueco. ¿Algo más de fruta?"
     - ✗ "No entiendo nada." reaction "Que si quiere ALGO MÁS, hijo."
     - hint: "She's asking if you want anything else."
  3. npc "¿Los aguacates los quiere para hoy o para mañana?"
     - ✓ "Para mañana, por favor." reaction "Entonces le doy de estos, más duritos."
     - ✗ "Mañana es viernes." reaction "Ya lo sé. ¿Para hoy o para mañana?"
     - ✗ "Quiero pan." reaction "Esto es una frutería, cariño."
     - hint: "Avocados for today or tomorrow? (Ripeness!)"
  4. npc "Son ocho euros con cincuenta."
     - ✓ "¿Puedo pagar con tarjeta?" reaction "Sí, sí, la máquina está aquí."
     - ✗ "Tengo ocho años." reaction "Pues muy alto para tu edad. Ocho cincuenta."
     - ✗ "La cuenta, por favor." reaction "Esto no es un restaurante, hijo."
     - hint: "Ask if you can pay by card."
  5. npc "Aquí tiene. ¡Que tenga buen día!"
     - ✓ "Igualmente, ¡gracias!" reaction "¡Qué educado! Vuelva pronto."
     - ✗ "¡Felicidades!" reaction "¿Felicidades de qué? Ande, ande."
     - ✗ "¡Bienvenida!" reaction "¿Bienvenida yo? Si esta es mi casa."
     - hint: "Wish her the same back."

### Scenarios for the implementer to author (same pattern, 5-6 steps each)

Write these following the gold standard exactly (plausible distractors, personality in reactions, English hints). Mark them clearly in a code comment as `NEEDS NATIVE REVIEW`.

- sv: `sv-grocery` (ICA checkout, boss "Kassören Kent"), `sv-train` (buying a ticket at Centralstationen, boss "Konduktören Kerstin"), `sv-smalltalk` (neighbor in the laundry room, boss "Grannen Gösta")
- es: `es-cafe` (ordering breakfast, boss "Camarero Paco"), `es-train` (ticket window at Atocha, boss "Taquillera Trini"), `es-smalltalk` (chatty taxi driver, boss "Taxista Toni")

## Acceptance checklist

- [ ] `npm run build` passes (tsc + vite)
- [ ] Both languages playable end to end (test by picking each mascot user... no — by the profile's target language; test with both accounts or temporarily flip `useLangs`)
- [ ] Wrong answer: heart lost, recovery line shown, same step re-shuffled
- [ ] Loss at 0 hearts with retry; win pays XP exactly once (guard double-fire like other games do with a ref)
- [ ] Cleared badge persists per user in localStorage
- [ ] Sounds fire (correct/wrong); ResultScreen used for the win
- [ ] Works at 390px wide viewport
- [ ] Gold scenarios included VERBATIM; authored scenarios flagged `NEEDS NATIVE REVIEW`
- [ ] Commit style: `feat: conversation boss fight with scripted scenarios`, Co-Authored-By trailer like previous commits

## Out of scope (do not build)

- Open/AI-driven conversation
- Typed or phrase-built answers inside the fight (future: reuse SentenceBuilder)
- Supabase persistence of scenario completion
- Boss character art
- More than 8 scenarios
