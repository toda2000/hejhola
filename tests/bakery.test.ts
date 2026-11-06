import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseBakeryPhrase } from '../src/lib/bakery-phrase.ts'
import bakery from '../netlify/functions/bakery.mjs'

test('recap selects the actual order and never fabricates an empty-session phrase', () => {
  assert.equal(chooseBakeryPhrase([]), null)
  assert.deepEqual(chooseBakeryPhrase([
    { speaker: 'Baker', text: '¡Hola! ¿Qué te doy?' },
    { speaker: 'You', text: 'Quiero cuatro marraquetas, por favor.' },
    { speaker: 'Baker', text: '¿Algo más?' },
  ]), { es: 'Quiero cuatro marraquetas, por favor', sv: 'Jag vill ha fyra frallor, tack' })
  assert.deepEqual(chooseBakeryPhrase([
    { speaker: 'You', text: '¿Tiene pan amasado?' },
  ]), { es: '¿Tiene pan amasado?', sv: '' })
  assert.equal(chooseBakeryPhrase([{ speaker: 'You', text: 'Hur säger man fralla?' }]), null)
})

test('the paid call is gated by server-verified household auth', async t => {
  const keys = { VITE_SUPABASE_URL: 'https://test.invalid', VITE_SUPABASE_ANON_KEY: 'public-test', OPENAI_API_KEY: 'server-test' }
  const previous = Object.fromEntries(Object.keys(keys).map(key => [key, process.env[key]]))
  Object.assign(process.env, keys)
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
  let valid = false
  let paidCalls = 0
  const handler = t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (String(url) === 'https://test.invalid/auth/v1/user') {
      assert.equal(init.headers.authorization, 'Bearer signed-in')
      return Response.json(valid ? { id: 'household-user' } : {}, { status: valid ? 200 : 401 })
    }
    assert.equal(String(url), 'https://api.openai.com/v1/realtime/calls')
    assert.equal(init.headers.Authorization, 'Bearer server-test')
    assert.equal(init.body.get('sdp'), 'v=0')
    const config = JSON.parse(init.body.get('session'))
    assert.equal(config.type, 'realtime')
    assert.equal(config.audio.input.turn_detection.type, 'semantic_vad')
    assert.equal(config.audio.input.turn_detection.eagerness, 'medium')
    paidCalls++
    return new Response('sdp-answer', { status: 201 })
  })
  const offer = (authorization: string) => new Request('https://app.invalid/.netlify/functions/bakery', {
    method: 'POST', headers: { authorization, 'content-type': 'application/sdp' }, body: 'v=0',
  })
  assert.equal((await bakery(offer(''))).status, 401)
  assert.equal(handler.mock.callCount(), 0)
  assert.equal((await bakery(offer('Bearer signed-in'))).status, 401)
  assert.equal(paidCalls, 0)
  valid = true
  const response = await bakery(offer('Bearer signed-in'))
  assert.equal(await response.text(), 'sdp-answer')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(paidCalls, 1)
})
