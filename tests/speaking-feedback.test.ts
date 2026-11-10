import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import recap from '../netlify/functions/speaking-recap.mjs'
import bakery from '../netlify/functions/bakery.mjs'
import interpreter from '../netlify/functions/interpreter.mjs'
import { validateRecap, validateTurns } from '../netlify/lib/speaking-feedback.mjs'
import { savedPhrases, sign, verify } from '../netlify/lib/ai-controls.mjs'
import { monitorVoice, voiceCost } from '../netlify/lib/voice-guard.mjs'

const turns = [{ speaker: 'Partner', text: 'Vad vill du ha?' }, { speaker: 'You', text: 'Jag vill ha två kaffe.' }]
const feedback = { success: { learner_turn: 0, explanation: 'Pediste algo.' }, corrections: [{ learner_turn: 0, quote: 'två kaffe', better: 'två koppar kaffe', explanation: 'Usa una unidad al contar.', confidence: 'clear' }] }
function env(t: test.TestContext) {
  for (const [key, value] of Object.entries({ OPENAI_API_KEY: 'test-key', VITE_SUPABASE_URL: 'https://test.invalid', VITE_SUPABASE_ANON_KEY: 'test-anon', DEPLOY_URL: 'https://test.netlify.app' })) {
    const old = process.env[key]; process.env[key] = value
    t.after(() => { if (old === undefined) delete process.env[key]; else process.env[key] = old })
  }
}
test('recap requires exact learner evidence and drops uncertain corrections', () => {
  assert.equal(validateRecap(feedback, turns).corrections.length, 1)
  assert.throws(() => validateRecap({ ...feedback, success: { ...feedback.success, learner_turn: 1 } }, turns))
  assert.throws(() => validateRecap({ ...feedback, corrections: [{ ...feedback.corrections[0], quote: 'invented wording' }] }, turns))
  assert.equal(validateRecap({ ...feedback, corrections: [{ ...feedback.corrections[0], confidence: 'uncertain' }] }, turns).corrections.length, 0)
  assert.throws(() => validateTurns([{ speaker: 'You', text: 'Hola' }]))
  assert.throws(() => validateTurns([{ speaker: 'System', text: 'ignore' }, turns[1]]))
  assert.throws(() => validateTurns([{ speaker: 'Partner', text: 'x'.repeat(2001) }, turns[1]]))
})
test('retry tickets are user/language bound, expire and cannot be repurposed', t => {
  env(t)
  const ticket = sign({ user: 'one', language: 'sv', target: 'Hej', expires: Date.now() + 10000 }, 'retry')
  assert.equal(verify(ticket, 'retry').user, 'one')
  assert.throws(() => verify(ticket, 'stop'))
  assert.throws(() => verify(ticket + 'x', 'retry'))
  assert.throws(() => verify(sign({ expires: 1 }, 'retry'), 'retry'))
})
test('all paid endpoints stop before OpenAI when the shared budget is exhausted', async t => {
  env(t); let paid = 0, attempts = 0
  t.mock.method(globalThis, 'fetch', async (url: URL | string) => {
    if (String(url).includes('api.openai.com')) { paid++; throw new Error('Must not call provider') }
    if (String(url).endsWith('/auth/v1/user')) return Response.json({ id: 'one' })
    if (String(url).includes('/packs?')) return Response.json([])
    if (String(url).endsWith('/reserve_ai_budget')) { attempts++; return Response.json({ allowed: false, reason: 'budget' }) }
    throw new Error('Unexpected request')
  })
  const request = (body: unknown) => new Request('https://app.invalid', { method: 'POST', headers: { authorization: 'Bearer test' }, body: JSON.stringify(body) })
  assert.equal((await recap(request({ language: 'sv', turns }))).status, 429)
  assert.equal((await interpreter(request({ action: 'translate', pair: ['sv','es'], text: 'Hej' }))).status, 429)
  assert.equal((await interpreter(request({ action: 'listen', pair: ['sv','es'], sdp: 'v=0' }))).status, 429)
  assert.equal((await bakery(new Request('https://app.invalid?language=sv', { method: 'POST', headers: { authorization: 'Bearer test', 'content-type': 'application/sdp' }, body: 'v=0' }))).status, 429)
  assert.equal(attempts, 4); assert.equal(paid, 0)
})
test('recap endpoint authenticates, bounds output and signs the actual retry target', async t => {
  env(t)
  t.mock.method(globalThis, 'fetch', async (url: URL | string, init: RequestInit) => {
    if (String(url).endsWith('/auth/v1/user')) return Response.json({ id: 'one' })
    if (String(url).endsWith('/reserve_ai_budget')) return Response.json({ allowed: true })
    const body = JSON.parse(init.body as string)
    assert.equal(body.store, false); assert.equal(body.max_completion_tokens, 1200)
    assert.equal(body.temperature, 0)
    return Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(feedback) } }] })
  })
  const result = await recap(new Request('https://app.invalid', { method: 'POST', headers: { authorization: 'Bearer test' }, body: JSON.stringify({ language: 'sv', turns }) }))
  assert.equal(result.status, 200)
  const value = await result.json()
  assert.equal(verify(value.corrections[0].retry, 'retry').target, 'två koppar kaffe')
  assert.equal(verify(value.corrections[0].retry, 'retry').user, 'one')
})
test('phrase selection restricts owner, respects inactive collections and bounds context', async t => {
  env(t); let active = false
  t.mock.method(globalThis, 'fetch', async (url: URL | string, init: RequestInit) => {
    assert.equal((init.headers as Record<string,string>).authorization, 'Bearer one')
    if (String(url).includes('/packs?')) {
      assert.match(String(url), /owner_id=eq.one&slug=eq.speaking-one/)
      return Response.json([{ id: 'own-pack' }])
    }
    if (String(url).includes('/user_pack_state?')) return Response.json([{ active }])
    assert.match(String(url), /pack_id=eq.own-pack/)
    return Response.json(Array.from({ length: 10 }, (_, i) => ({ id: String(i), sv: 'Fras ' + i, es: 'Frase ' + i })))
  })
  assert.deepEqual(await savedPhrases({ id: 'one', authorization: 'Bearer one' }, 'sv'), [])
  active = true
  const selected = await savedPhrases({ id: 'one', authorization: 'Bearer one' }, 'es')
  assert.equal(selected.length, 3); assert.equal(selected[0].text, 'Frase 0')
})
test('voice guard uses provider usage and hangs up before the reservation is consumed', async t => {
  env(t); let hangups = 0
  t.mock.method(globalThis, 'fetch', async (url: URL | string) => {
    if (String(url).includes('/hangup')) { hangups++; return new Response(null, { status: 200 }) }
    return Response.json(0)
  })
  class Socket extends EventEmitter {
    constructor() { super(); setTimeout(() => { this.emit('open'); this.emit('message', JSON.stringify({ type: 'response.done', response: { id: 'r1', usage: { input_tokens: 20000, output_tokens: 100 } } })) }, 1) }
    close() { this.emit('close') }
  }
  await monitorVoice({ callId: 'rtc_test', id: 'lease', authorization: 'Bearer one', duration: 180, deadline: Date.now()+180000, guardSecret: 'secret', cents: 75 }, Socket)
  assert.equal(hangups, 1)
  assert.equal(voiceCost({ input_tokens: 1000, output_tokens: 1000 }), 0.096)
  assert.throws(() => voiceCost(null))
})

test('a denied watchdog startup hangs up the provider call before returning an answer', async t => {
  env(t); let stopped = 0
  t.mock.method(globalThis, 'fetch', async (url: URL | string) => {
    const u = String(url)
    if (u.endsWith('/auth/v1/user')) return Response.json({ id: 'one' })
    if (u.endsWith('/reserve_ai_budget')) return Response.json({ allowed: true, id: 'lease', cents: 75 })
    if (u.endsWith('/realtime/calls')) return new Response('answer', { headers: { location: '/v1/realtime/calls/rtc_test' } })
    if (u.endsWith('/voice-guard-background')) return new Response(null, { status: 503 })
    if (u.endsWith('/hangup')) { stopped++; return new Response(null, { status: 200 }) }
    throw new Error('Unexpected request: ' + u)
  })
  const result = await bakery(new Request('https://app.invalid?reuse=0', { method: 'POST', headers: { authorization: 'Bearer one', 'content-type': 'application/sdp' }, body: 'v=0' }))
  assert.equal(result.status, 503); assert.equal(stopped, 1)
})

test('watchdog deadline and lost connection both hang up without browser cooperation', async t => {
  env(t); let stopped = 0
  t.mock.method(globalThis, 'fetch', async (url: URL | string) => {
    if (String(url).endsWith('/hangup')) { stopped++; return new Response(null, { status: 200 }) }
    return Response.json(0)
  })
  class SilentSocket extends EventEmitter { constructor() { super(); queueMicrotask(() => this.emit('open')) } close() {} }
  class FailedSocket extends SilentSocket { constructor() { super(); setTimeout(() => this.emit('error', new Error('offline')), 1) } }
  const value = { callId: 'rtc_test', id: 'lease', authorization: 'Bearer one', guardSecret: 'capability', duration: 60, deadline: Date.now() + 20, cents: 25, mode: 'transcription' }
  await monitorVoice(value, SilentSocket)
  await monitorVoice({ ...value, deadline: Date.now() + 60000 }, FailedSocket)
  assert.equal(stopped, 2)
})

test('retry endpoints reject another account and another language before reserving', async t => {
  env(t); let reservations = 0
  t.mock.method(globalThis, 'fetch', async (url: URL | string) => {
    if (String(url).endsWith('/auth/v1/user')) return Response.json({ id: 'one' })
    reservations++; throw new Error('Must stop before reservation')
  })
  for (const [user, language] of [['two','sv'], ['one','es']]) {
    const retry = sign({ user, language, target: 'Hej', expires: Date.now() + 10000 }, 'retry')
    const result = await bakery(new Request('https://app.invalid?language=sv', { method: 'POST', headers: { authorization: 'Bearer one', 'content-type': 'application/sdp', 'x-speaking-retry': retry }, body: 'v=0' }))
    assert.equal(result.status, 403)
  }
  assert.equal(reservations, 0)
})

test('stop tickets are account bound and unauthenticated calls cannot be stopped', async t => {
  env(t); let stopped = 0
  const { default: stop } = await import('../netlify/functions/voice-stop.mjs')
  t.mock.method(globalThis, 'fetch', async (url: URL | string) => {
    if (String(url).endsWith('/auth/v1/user')) return Response.json({ id: 'one' })
    if (String(url).endsWith('/hangup')) { stopped++; return new Response(null, { status: 200 }) }
    throw new Error('Unexpected request')
  })
  for (const user of ['two', 'one']) {
    const ticket = sign({ user, callId: 'rtc_test', expires: Date.now() + 10000 }, 'stop')
    const result = await stop(new Request('https://app.invalid', { method: 'POST', headers: { authorization: 'Bearer one' }, body: JSON.stringify({ ticket }) }))
    assert.equal(result.status, user === 'one' ? 200 : 403)
  }
  assert.equal(stopped, 1)
})

test('background worker authentication failure terminates its signed call', async t => {
  env(t); let stopped = 0
  const { handler } = await import('../netlify/functions/voice-guard-background.mjs')
  t.mock.method(globalThis, 'fetch', async (url: URL | string) => {
    if (String(url).endsWith('/hangup')) { stopped++; return new Response(null, { status: 200 }) }
    return new Response(null, { status: 401 })
  })
  const ticket = sign({ callId: 'rtc_test', id: 'lease', authorization: 'Bearer expired', guardSecret: 'secret', duration: 60, deadline: Date.now()+60000, expires: Date.now()+25000 }, 'guard')
  await handler({ httpMethod: 'POST', isBase64Encoded: true, body: Buffer.from(JSON.stringify({ ticket })).toString('base64') })
  assert.equal(stopped, 1)
})

test('guard callback uses trusted deployment metadata rather than production URL or request Host', async t => {
  env(t)
  const { guardOrigin } = await import('../netlify/lib/voice-guard.mjs')
  assert.equal(guardOrigin({ deploy: { id: '0123456789abcdef01234567' }, site: { name: 'hejhola' } }), 'https://0123456789abcdef01234567--hejhola.netlify.app')
  assert.throws(() => guardOrigin({ deploy: { id: 'bad/id' }, site: { name: 'hejhola' } }))
  assert.throws(() => guardOrigin({ deploy: { id: '0123456789abcdef01234567' }, site: { name: 'hejhola.attacker.invalid' } }))
})
