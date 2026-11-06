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
  const env = { OPENAI_API_KEY: 'test-key', VITE_SUPABASE_URL: 'https://auth.invalid', VITE_SUPABASE_ANON_KEY: 'public-test' }
  for (const [key, value] of Object.entries(env)) {
    const old = process.env[key]
    process.env[key] = value
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old })
  }
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).endsWith('/auth/v1/user')) return Response.json({ id: 'test-user' })
    assert.equal(String(url), 'https://api.openai.com/v1/realtime/client_secrets')
    const session = JSON.parse(options.body).session
    assert.equal(session.type, 'transcription')
    assert.equal(session.audio.input.turn_detection, null)
    assert.deepEqual(session.audio.input.transcription.languages, ['es','sv'])
    assert.equal(session.audio.output, undefined)
    return Response.json({ value: 'short-lived' })
  })
  const req = (token: string) => new Request('https://app.invalid', { method: 'POST', headers: { authorization: token },
    body: JSON.stringify({ action: 'listen', pair: ['es','sv'] }) })
  assert.equal((await interpreter(req(''))).status, 401)
  assert.equal(fetch.mock.callCount(), 0)
  assert.deepEqual(await (await interpreter(req('Bearer test'))).json(), { secret: 'short-lived' })
  assert.equal(fetch.mock.callCount(), 2)
})

