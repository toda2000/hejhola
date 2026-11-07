import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseStory, journeyKey } from '../src/lib/story-rotation.ts'
import { storyConversations, storyScenario } from '../src/content/story-conversations.ts'
import type { LearningProgress } from '../src/lib/learning'

const progress = (id: string, language: 'sv' | 'es', done = false, kind: 'story' | 'speaking' = 'story'): LearningProgress => ({
  user_id: 'test', content_id: id, language, kind, position: 3,
  completed_at: done ? '2026-11-07T12:00:00Z' : null, updated_at: '2026-11-07T12:00:00Z',
})
test('rotation changes daily, uses every story at each level and stays stable on reload', () => {
  for (const language of ['sv', 'es'] as const) {
    for (const level of ['Easy', 'A little harder'] as const) {
      const ids = new Set(Array.from({ length: 4 }, (_, i) => chooseStory([], language, `2026-11-${7+i}`, level, null).id))
      assert.equal(ids.size, 4)
      assert.deepEqual(chooseStory([], language, '2026-11-7', level, null), chooseStory([], language, '2026-11-7', level, null))
    }
  }
})
test('a started story survives a new day and a finished conversation rotates onward', () => {
  const choice = { id: 'after-work', startedAt: '2026-11-06T12:00:00Z' }
  assert.deepEqual(chooseStory([progress('after-work', 'es', true)], 'es', '2026-11-8', 'Easy', choice), { id: 'after-work', continuing: true })
  const rows = [progress('after-work', 'es', true), progress('story-after-work', 'es', true, 'speaking')]
  assert.notEqual(chooseStory(rows, 'es', '2026-11-8', 'Easy', choice).id, 'after-work')
  // An old completion must not finish a new attempt.
  assert.equal(chooseStory(rows, 'es', '2026-11-8', 'Easy', { ...choice, startedAt: '2026-11-08T12:00:00Z' }).id, 'after-work')
})
test('language history, account selections and difficulty never leak into one another', () => {
  const rows = [progress('after-work', 'sv')]
  assert.equal(chooseStory(rows, 'sv', '2026-11-8', 'Easy', null).continuing, true)
  assert.equal(chooseStory(rows, 'es', '2026-11-8', 'Easy', null).continuing, false)
  assert.equal(chooseStory(rows, 'sv', '2026-11-8', 'A little harder', null).continuing, false)
  assert.notEqual(journeyKey('wife', 'sv'), journeyKey('tobias', 'sv'))
  assert.notEqual(journeyKey('wife', 'sv'), journeyKey('wife', 'es'))
})
test('unread stories come first and the finished library still rotates', () => {
  const rows = ['the-bag', 'last-roll', 'one-more-lemon'].map(id => progress(id, 'es', true))
  assert.equal(chooseStory(rows, 'es', '2026-11-8', 'Easy', null).id, 'after-work')
  const all = storyConversations.flatMap(s => [progress(s.id, 'es', true), progress('story-' + s.id, 'es', true, 'speaking')])
  assert.notEqual(chooseStory(all, 'es', '2026-11-8', 'Easy', { id: 'after-work', startedAt: '2026-11-06' }).id, 'after-work')
})
test('all eight story continuations exist in both languages and invalid IDs stay rejected', () => {
  assert.equal(storyConversations.length, 8)
  for (const story of storyConversations) for (const language of ['sv', 'es'] as const) {
    const scenario = storyScenario('story-' + story.id, language)!
    assert(scenario.instructions.includes(story.greeting[language]))
    assert(scenario.instructions.includes(story.context))
  }
  assert.equal(storyScenario('story-invented', 'es'), undefined)
  assert.equal(storyScenario('after-work', 'es'), undefined)
})
