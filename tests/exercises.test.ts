import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { exercises, splitExercises } from '../src/content/exercises.ts'

const paths = (list: { path: string }[]) => list.map((exercise) => exercise.path)

test('with no recent rounds only the core exercises stay in view', () => {
  const { shown, more } = splitExercises(exercises, [])
  assert.deepEqual(paths(shown), ['practice/stories', 'practice/interpreter', 'practice/speaking', 'flashcards', 'games/type', 'games/starred'])
  assert.equal(shown.length + more.length, exercises.length)
})

test('a recently played exercise moves back into view and nothing is dropped', () => {
  const { shown, more } = splitExercises(exercises, ['hear_pick', 'memory', 'duel', 'not-a-game'])
  assert.ok(paths(shown).includes('games/hear'))
  assert.ok(paths(shown).includes('games/memory'))
  assert.ok(paths(more).includes('games/choice'))
  assert.deepEqual([...paths(shown), ...paths(more)].sort(), paths(exercises).sort())
})

test('every exercise has a route, and session names are unique', () => {
  const routes = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
  for (const exercise of exercises)
    assert.ok(routes.includes(`path="/${exercise.path}`), 'No route for ' + exercise.path)
  const sessions = exercises.flatMap((exercise) => exercise.session ?? [])
  assert.equal(new Set(sessions).size, sessions.length)
})

test('session names match what each game records', () => {
  const source = (file: string) => readFileSync(new URL('../src/' + file, import.meta.url), 'utf8')
  const recorded: Record<string, string> = {
    flashcards: 'pages/Flashcards.tsx', type_translation: 'games/TypingExercise.tsx', fill_blank: 'games/TypingExercise.tsx',
    dictation: 'games/TypingExercise.tsx', multiple_choice: 'games/MultipleChoice.tsx', hear_pick: 'games/HearPick.tsx',
    articles: 'games/Articles.tsx', builder: 'games/SentenceBuilder.tsx', boss: 'games/BossFight.tsx', memory: 'games/MemoryMatch.tsx',
    scramble: 'games/Scramble.tsx', blitz: 'games/Blitz.tsx', falling: 'games/FallingWords.tsx', hangman: 'games/Hangman.tsx', rain: 'games/WordRain.tsx',
  }
  for (const exercise of exercises) {
    if (!exercise.session || ['tricky', 'starred'].includes(exercise.session)) continue
    const file = recorded[exercise.session]
    assert.ok(file, 'Unchecked session name ' + exercise.session)
    assert.ok(source(file).includes(`'${exercise.session}'`), exercise.session + ' is not recorded by ' + file)
  }
  // Tricky and Saved words record their mode name.
  assert.match(source('App.tsx'), /FocusDrill mode="tricky"/)
  assert.match(source('App.tsx'), /FocusDrill mode="starred"/)
  assert.match(source('games/FocusDrill.tsx'), /finishGame\(session\.user\.id, mode,/)
})
