import test from 'node:test'
import assert from 'node:assert/strict'
import { PracticeOutbox } from '../src/lib/outbox.ts'
import type { PracticeEvent } from '../src/lib/outbox.ts'
const event = (id: string, userId = 'a'): PracticeEvent => ({
  id,
  userId,
  kind: 'log',
  payload: { log: {} },
})
function storage() {
  const values = new Map<string, string>()
  return {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => {
      values.set(k, v)
    },
  }
}
test('a failed save survives reload and retries in order', async () => {
  const store = storage(),
    box = new PracticeOutbox(store, 'test')
  box.enqueue(event('1'))
  box.enqueue(event('2'))
  await box.flush('a', async () => {
    throw Error('Network unavailable')
  })
  assert.equal(box.pending('a').length, 2)
  assert.ok(box.error)
  const restored = new PracticeOutbox(store, 'test'),
    sent: string[] = []
  await restored.flush('a', async (e) => {
    sent.push(e.id)
  })
  assert.deepEqual(sent, ['1', '2'])
  assert.equal(restored.pending('a').length, 0)
  assert.equal(new PracticeOutbox(store, 'test').pending('a').length, 0)
})

test('reading and speaking events survive reload for their own account', async () => {
  const store = storage(), box = new PracticeOutbox(store, 'learning')
  const activity: PracticeEvent = { id: 'activity-1', userId: 'a', kind: 'activity', payload: { kind: 'story', complete: true, position: 10 } }
  box.enqueue(activity)
  const restored = new PracticeOutbox(store, 'learning')
  assert.deepEqual(restored.pending('a'), [activity])
  assert.deepEqual(restored.pending('b'), [])
  await restored.flush('a', async e => { assert.deepEqual(e, activity) })
  assert.deepEqual(new PracticeOutbox(store, 'learning').pending('a'), [])
})
test('failed second event retains only the unsaved event', async () => {
  const box = new PracticeOutbox(storage(), 'test')
  box.enqueue(event('1'))
  box.enqueue(event('2'))
  await box.flush('a', async (e) => {
    if (e.id === '2') throw Error('failure')
  })
  assert.deepEqual(
    box.pending('a').map((e) => e.id),
    ['2'],
  )
})
test('account changes stop replay and preserve the other account queue', async () => {
  const box = new PracticeOutbox(storage(), 'test')
  box.enqueue(event('1', 'a'))
  box.enqueue(event('2', 'a'))
  box.enqueue(event('3', 'b'))
  let current = 'a'
  const sent: string[] = []
  await box.flush(
    'a',
    async (e) => {
      sent.push(e.id)
      current = 'b'
    },
    () => current === 'a',
  )
  assert.deepEqual(sent, ['1'])
  assert.equal(box.pending('a').length, 1)
  assert.equal(box.pending('b').length, 1)
  await box.flush('b', async (e) => {
    sent.push(e.id)
  })
  assert.deepEqual(sent, ['1', '3'])
  assert.equal(box.pending('a').length, 1)
})
test('concurrent flushes do not send an event twice', async () => {
  const box = new PracticeOutbox(storage(), 'test')
  box.enqueue(event('1'))
  let count = 0
  await Promise.all([
    box.flush('a', async () => {
      count++
      await new Promise((r) => setTimeout(r, 10))
    }),
    box.flush('a', async () => {
      count++
    }),
  ])
  assert.equal(count, 1)
})
test('damaged local storage does not crash the app', () => {
  const store = storage()
  store.setItem('test', 'not json')
  assert.deepEqual(new PracticeOutbox(store, 'test').pending('a'), [])
})
test('full storage is visible and keeps the unsent event in memory', () => {
  const box = new PracticeOutbox(
    {
      getItem: () => null,
      setItem: () => {
        throw Error('QuotaExceededError')
      },
    },
    'test',
  )
  box.enqueue(event('1'))
  assert.match(box.error ?? '', /storage is full/)
  assert.equal(box.pending('a').length, 1)
})
