import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseBakeryPhrase, chooseSpeakingPhrase, conversationPhrases } from '../src/lib/bakery-phrase.ts'
import bakery from '../netlify/functions/bakery.mjs'
import { storyConversations } from '../src/content/story-conversations.ts'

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
  const keys = { VITE_SUPABASE_URL: 'https://test.invalid', VITE_SUPABASE_ANON_KEY: 'public-test', OPENAI_API_KEY: 'server-test', DEPLOY_URL: 'https://guard-test.netlify.app' }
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
  const prompts: string[] = []
  const handler = t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (String(url) === 'https://test.invalid/auth/v1/user') {
      assert.equal(init.headers.authorization, 'Bearer signed-in')
      return Response.json(valid ? { id: 'household-user' } : {}, { status: valid ? 200 : 401 })
    }
    if (String(url).includes('/rest/v1/packs?')) return Response.json([])
    if (String(url).endsWith('/rpc/reserve_ai_budget')) return Response.json({ allowed: true, id: 'lease', cents: 75 })
    if (String(url).endsWith('/rpc/ai_guard_state')) return Response.json(2)
    if (String(url).endsWith('/voice-guard-background')) return new Response(null, { status: 202 })
    assert.equal(String(url), 'https://api.openai.com/v1/realtime/calls')
    assert.equal(init.headers.Authorization, 'Bearer server-test')
    assert.equal(init.body.get('sdp'), 'v=0')
    const config = JSON.parse(init.body.get('session'))
    assert.equal(config.type, 'realtime')
    prompts.push(config.instructions)
    assert.equal(config.audio.input.turn_detection.type, 'semantic_vad')
    assert.equal(config.audio.input.turn_detection.eagerness, 'medium')
    paidCalls++
    return new Response('sdp-answer', { status: 201, headers: { location: '/v1/realtime/calls/rtc_test' } })
  })
  const offer = (authorization: string, scenario = 'bakery', language = 'es') => new Request('https://app.invalid/.netlify/functions/bakery?scenario=' + scenario + '&language=' + language, {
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
  for (const scenario of ['cafe', 'market']) assert.equal((await bakery(offer('Bearer signed-in', scenario))).status, 200)
  assert.match(prompts[0], /marraquetas/)
  assert.match(prompts[1], /barista.*café/s)
  assert.match(prompts[2], /paltas/)
  for (const prompt of prompts) {
    assert.match(prompt, /Swedish/)
    assert.match(prompt, /más lento/)
    assert.match(prompt, /full turn to try again/)
  }
  assert.equal((await bakery(offer('Bearer signed-in', 'invented'))).status, 400)
  assert.equal(paidCalls, 3)
  for (const scenario of ['bakery', 'cafe', 'market']) assert.equal((await bakery(offer('Bearer signed-in', scenario, 'sv'))).status, 200)
  for (const prompt of prompts.slice(3)) {
    assert.match(prompt, /native Spanish speaker learning Swedish/)
    assert.match(prompt, /Prata långsammare/)
    assert.match(prompt, /full turn to try again/)
    assert.match(prompt, /Swedish kronor/)
    assert.doesNotMatch(prompt, /Chilean Spanish|marraquetas|pesos/)
  }
  assert.match(prompts[3], /Vad får det lov att vara/)
  assert.match(prompts[4], /Vad vill du beställa/)
  assert.match(prompts[5], /Vad vill du ha idag/)
  assert.equal((await bakery(offer('Bearer signed-in', 'cafe', 'fr'))).status, 400)
  assert.equal(paidCalls, 6)
  for (const language of ['sv', 'es']) assert.equal((await bakery(offer('Bearer signed-in', 'free', language))).status, 200)
  for (const prompt of prompts.slice(6)) {
    assert.match(prompt, /Let the learner choose the topic/)
    assert.match(prompt, /change topics at any time/)
    assert.match(prompt, /full turn to try again/)
    assert.doesNotMatch(prompt, /End the purchase|before advancing the sale|model a short Spanish order|kronor|pesos/)
  }
  assert.match(prompts[6], /Swedish from Sweden/)
  assert.match(prompts[7], /Chilean Spanish/)
  assert.equal(paidCalls, 8)
  for (const language of ['sv', 'es']) for (const { id } of storyConversations) {
    assert.equal((await bakery(offer('', 'story-' + id, language))).status, 401)
    assert.equal((await bakery(offer('Bearer signed-in', 'story-' + id, language))).status, 200)
    const prompt = prompts.at(-1)!
    assert.match(prompt, /Continue from the ending/)
    assert.match(prompt, /never invent a learner reply/)
    assert.match(prompt, /STOP for a full turn/)
    assert.doesNotMatch(prompt, /End the purchase naturally|before advancing the sale/)
  }
  assert.equal(paidCalls, 8 + 2 * storyConversations.length)
  assert.equal((await bakery(offer('Bearer signed-in', 'story-invented'))).status, 400)
  assert.equal(paidCalls, 8 + 2 * storyConversations.length)
})

test('café and market recaps preserve what the learner said', () => {
  for (const es of ['Quiero un café con leche.', 'Quisiera medio kilo de paltas.']) {
    assert.equal(chooseBakeryPhrase([{ speaker: 'You', text: es }])?.es, es)
  }
})

test('Swedish recaps preserve Swedish wording and never save Spanish help as Swedish', () => {
  assert.equal(chooseSpeakingPhrase([], 'sv'), null)
  assert.equal(chooseSpeakingPhrase([{ speaker: 'You', text: '¿Cómo se dice bread rolls?' }], 'sv'), null)
  for (const sv of ['Jag skulle vilja ha två frallor.', 'Kan jag få en kaffe med mjölk?', 'Två äpplen, tack.', 'Prata långsammare, tack.']) {
    assert.deepEqual(chooseSpeakingPhrase([
      { speaker: 'Baker', text: 'Hej! Vad får det lov att vara?' },
      { speaker: 'You', text: sv },
      { speaker: 'Baker', text: 'Vill du ha något mer?' },
    ], 'sv'), { sv, es: '' })
  }
  assert.deepEqual(chooseSpeakingPhrase([{speaker:'You',text:'Quiero cuatro marraquetas, por favor.'}], 'es'),
    chooseBakeryPhrase([{speaker:'You',text:'Quiero cuatro marraquetas, por favor.'}]))
})

test('open conversation offers verbatim phrases about any topic, in both languages', () => {
  assert.deepEqual(conversationPhrases([]), [])
  const turns = [
    { speaker: 'You' as const, text: 'På helgerna spelar vi fotboll. Nästa år vill vi resa till Chile.' },
    { speaker: 'Partner' as const, text: '¿Qué te gusta cocinar?' },
    { speaker: 'You' as const, text: 'Ayer vi una película chilena. Después salí a caminar.' },
  ]
  const phrases = conversationPhrases(turns)
  assert.equal(phrases.length, 5)
  assert.equal(phrases[0].text, 'På helgerna spelar vi fotboll.')
  assert.equal(phrases[2].text, '¿Qué te gusta cocinar?')
  assert.equal(phrases[3].text, 'Ayer vi una película chilena.')
  assert(phrases.every(p => turns.some(t => t.speaker === p.speaker && t.text.includes(p.text))))
})
