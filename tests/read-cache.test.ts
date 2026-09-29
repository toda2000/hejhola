import test from 'node:test'
import assert from 'node:assert/strict'

const values: Record<string, string> = {}
const storage = new Proxy(
  {
    getItem: (key: string) => values[key] ?? null,
    setItem: (key: string, value: string) => {
      values[key] = value
    },
    removeItem: (key: string) => {
      delete values[key]
    },
  },
  {
    ownKeys: () => Object.keys(values),
    getOwnPropertyDescriptor: () => ({ configurable: true, enumerable: true }),
  },
)
Object.defineProperty(globalThis, 'localStorage', { value: storage })
Object.defineProperty(globalThis, 'window', { value: {} })
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true } })
const { withReadCache, setReadUser, clearReadCache } = await import(
  '../src/lib/read-cache.ts'
)
let result: { data: unknown; error: unknown } = {
  data: [{ value: 'account A' }],
  error: null,
}
class Query {
  url = new URL('https://example.invalid/rest/v1/words')
  method = 'GET'
  select() {
    return this
  }
  insert() {
    this.method = 'POST'
    return this
  }
  then(
    resolve: (value: unknown) => unknown,
    reject?: (error: unknown) => unknown,
  ) {
    return Promise.resolve(result).then(resolve, reject)
  }
}
const client = withReadCache({ from: () => new Query() } as never)
test('offline reads stay isolated to the signed-in account', async () => {
  setReadUser('a')
  await client.from('words').select()
  navigator.onLine = false
  result = { data: null, error: new Error('Network failure') }
  assert.deepEqual((await client.from('words').select()).data, [
    { value: 'account A' },
  ])
  setReadUser('b')
  assert.ok((await client.from('words').select()).error)
})
test('failed online reads are not disguised as cached success', async () => {
  setReadUser('a')
  navigator.onLine = true
  assert.ok((await client.from('words').select()).error)
})
test('writes never fall back to a read cache', async () => {
  navigator.onLine = false
  setReadUser('a')
  assert.ok((await client.from('words').insert({ value: 'new' })).error)
})
test('sign-out removes only that account’s read cache', async () => {
  values['hejhola-read-v1:b:example'] = 'retained'
  await clearReadCache('a')
  assert.ok(
    !Object.keys(values).some((key) => key.startsWith('hejhola-read-v1:a:')),
  )
  assert.equal(values['hejhola-read-v1:b:example'], 'retained')
})
