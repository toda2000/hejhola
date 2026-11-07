import test from 'node:test'
import assert from 'node:assert/strict'
import {
  matchAnswer,
  isAnswerCorrect,
  blankSentence,
  isSentenceCorrect,
} from '../src/lib/text.ts'
import { review, NEW_CARD } from '../src/lib/srs.ts'
import { computeStats } from '../src/lib/stats-core.ts'
import { fetchAll } from '../src/lib/data.ts'

test('translation accepts alternatives and separates explanations from answers', () => {
  assert.equal(matchAnswer('okej', 'gärna / okej'), 'correct')
  assert.equal(matchAnswer('gärna', 'gärna / okej'), 'correct')
  assert.equal(matchAnswer('tack', 'tack (artigt)'), 'correct')
  assert.equal(matchAnswer('okej', 'gärna', false, ['gärna', 'okej']), 'correct')
  assert.equal(matchAnswer('okej', 'gärna', true, ['okej']), 'wrong')
  assert.equal(matchAnswer('“God morgon!”', 'God morgon'), 'correct')
  assert.equal(matchAnswer('ar', 'är / vara'), 'close')
})

test('letters and accents that change meaning are not correct', () => {
  for (const [answer, expected] of [
    ['ano', 'el año'],
    ['ar', 'är'],
    ['si', 'sí'],
    ['el casa', 'la casa'],
    ['arbol', 'el árbol'],
  ]) {
    assert.equal(isAnswerCorrect(answer, expected), false)
    assert.equal(matchAnswer(answer, expected), 'close')
  }
})
test('case, punctuation and canonically equivalent unicode are accepted', () => {
  assert.equal(matchAnswer('  ¡ÁRBOL!  ', 'el árbol'), 'correct')
  assert.equal(matchAnswer('a\u030ar', 'år'), 'correct')
  assert.equal(matchAnswer('Buenos   días.', 'buenos días'), 'correct')
})
test('translation allows omitted articles while dictation requires them', () => {
  assert.equal(matchAnswer('casa', 'la casa'), 'correct')
  assert.equal(matchAnswer('casa', 'la casa', true), 'close')
  assert.equal(matchAnswer('un casa', 'la casa'), 'close')
})
test('typos are feedback rather than a passing answer', () => {
  assert.equal(matchAnswer('graciass', 'gracias'), 'close')
  assert.equal(isAnswerCorrect('graciass', 'gracias'), false)
  assert.equal(matchAnswer('perro', 'gato'), 'wrong')
})
test('blank sentences only hide whole words, including Swedish letters', () => {
  assert.equal(
    blankSentence('Det här är år av arbete.', 'år'),
    'Det här är _____ av arbete.',
  )
  assert.equal(
    blankSentence('Katten är en katt.', 'katt'),
    'Katten är en _____.',
  )
})
test('sentence checking accepts curated alternatives without accepting arbitrary permutations', () => {
  const expected = ['Jag', 'lär mig', 'svenska', 'idag'],
    alt = [['Idag', 'lär jag mig', 'svenska']]
  assert.equal(
    isSentenceCorrect(['idag', 'lär jag mig', 'svenska.'], expected, alt),
    true,
  )
  assert.equal(
    isSentenceCorrect(['svenska', 'jag', 'idag', 'lär mig'], expected, alt),
    false,
  )
})
test('failed recall resets repetitions and comes back in ten minutes', () => {
  const now = new Date('2026-09-29T12:00:00Z')
  const state = review(
    { ease: 1.3, interval_days: 30, reps: 7, lapses: 2 },
    'again',
    now,
  )
  assert.equal(state.reps, 0)
  assert.equal(state.lapses, 3)
  assert.equal(state.ease, 1.3)
  assert.equal(state.due_at.toISOString(), '2026-09-29T12:10:00.000Z')
})
test('successful reviews grow intervals and never exceed one year', () => {
  const first = review(NEW_CARD, 'good'),
    second = review(first, 'good'),
    third = review(second, 'good')
  assert.equal(first.interval_days, 1)
  assert.equal(second.interval_days, 3)
  assert.ok(third.interval_days > 3)
  assert.equal(
    review({ ease: 4, interval_days: 365, reps: 10, lapses: 0 }, 'easy')
      .interval_days,
    365,
  )
})
test('total XP includes older history', () => {
  const today = new Date().toISOString()
  const stats = computeStats(
    [
      { xp: 800, played_at: '2020-01-01T12:00:00Z' },
      { xp: 35, played_at: today },
    ],
    30,
  )
  assert.equal(stats.totalXp, 835)
  assert.equal(stats.todayXp, 35)
  assert.equal(stats.level, 3)
})
function sessions(days: number[]) {
  return days.map((day) => {
    const d = new Date()
    d.setDate(d.getDate() - day)
    return { xp: 30, played_at: d.toISOString() }
  })
}
test('streak freeze requires seven completed days before the gap', () => {
  assert.equal(computeStats(sessions([0, 1, 3, 4, 5]), 30).streak, 2)
  assert.equal(
    computeStats(sessions([0, 1, 3, 4, 5, 6, 7, 8, 9]), 30).streak,
    9,
  )
  assert.equal(computeStats(sessions([1, 2]), 30).streak, 2)
  assert.equal(computeStats([], 30).streak, 0)
})
test('pagination reads beyond server limits and propagates a later page failure', async () => {
  const data = Array.from({ length: 1201 }, (_, i) => i),
    calls: number[] = []
  assert.deepEqual(
    await fetchAll<number>(async (from, to) => {
      calls.push(from)
      return { data: data.slice(from, to + 1), error: null }
    }),
    data,
  )
  assert.deepEqual(calls, [0, 500, 1000])
  await assert.rejects(
    fetchAll(async (from, to) => ({
      data: data.slice(from, to + 1),
      error: from >= 500 ? new Error('page failed') : null,
    })),
    /page failed/,
  )
})

test('blank sentences omit dictionary articles when context has a possessive', () => {
  assert.equal(
    blankSentence('Mi madre cocina muy bien.', 'la madre'),
    'Mi _____ cocina muy bien.',
  )
})
