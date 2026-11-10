import assert from 'node:assert/strict'
import test from 'node:test'
import interpreter, { splitCaption } from '../netlify/functions/interpreter.mjs'

test('a change of language without a pause retains both originals exactly', () => {
  const text = '¿A qué hora nos juntamos mañana? Funkar det efter jobbet?'
  assert.deepEqual(splitCaption(text, {
    source: 'es', translation: 'Vilken tid ska vi ses i morgon?',
    switches: [{ starts_with: 'Funkar det', source: 'sv', translation: '¿Te parece bien después del trabajo?' }],
  }, ['sv', 'es']), [
    { original: '¿A qué hora nos juntamos mañana?', source: 'es', translation: 'Vilken tid ska vi ses i morgon?' },
    { original: 'Funkar det efter jobbet?', source: 'sv', translation: '¿Te parece bien después del trabajo?' },
  ])
  assert.throws(() => splitCaption('Hola', { source: 'es', translation: 'Hej',
    switches: [{ starts_with: 'invented', source: 'sv', translation: 'sí' }] }, ['sv', 'es']))
})

test('one authenticated text-only transcription session uses BOTH selected languages', async t => {
  const env = { OPENAI_API_KEY: 'test-key', VITE_SUPABASE_URL: 'https://auth.invalid', VITE_SUPABASE_ANON_KEY: 'public-test', DEPLOY_URL: 'https://test.netlify.app' }
  for (const [key, value] of Object.entries(env)) {
    const old = process.env[key]
    process.env[key] = value
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old })
  }
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).endsWith('/auth/v1/user')) return Response.json({ id: 'test-user' })
    if (String(url).endsWith('/rpc/reserve_ai_budget')) return Response.json({ allowed: true, id: 'lease', cents: 25 })
    if (String(url).endsWith('/voice-guard-background')) return new Response(null, { status: 202 })
    if (String(url).endsWith('/ai_guard_state')) { assert.equal(JSON.parse(options.body).p_secret.length, 64); return Response.json(2) }
    assert.equal(String(url), 'https://api.openai.com/v1/realtime/calls')
    const session = JSON.parse(options.body.get('session'))
    assert.equal(session.type, 'transcription')
    assert.equal(session.audio.input.turn_detection, null)
    assert.deepEqual(session.audio.input.transcription.languages, ['es','sv'])
    assert.equal(session.audio.output, undefined)
    return new Response('v=0 answer', { headers: { location: '/v1/realtime/calls/rtc_test' } })
  })
  const req = (token: string) => new Request('https://app.invalid', { method: 'POST', headers: { authorization: token },
    body: JSON.stringify({ action: 'listen', pair: ['es','sv'], sdp: 'v=0' }) })
  assert.equal((await interpreter(req(''))).status, 401)
  assert.equal(fetch.mock.callCount(), 0)
  const result = await (await interpreter(req('Bearer test'))).json()
  assert.equal(result.sdp, 'v=0 answer'); assert.equal(result.secret, undefined); assert.ok(result.ticket)
  assert.equal(fetch.mock.callCount(), 5)
})

