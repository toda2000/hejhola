import { findScenario } from '../../src/content/speaking-scenarios.ts'
// Netlify's Web Request handler. Audio travels directly between browser and OpenAI.
const headers = { 'Cache-Control': 'no-store' }
const problem = (status, error) => Response.json({ error }, { status, headers })

const instructions = `
Use clear, gently paced Chilean Spanish. Short turns, one question at a time.
If the customer switches to English or Swedish to find a word, briefly explain it in that language,
model a short Spanish order and stop talking. Give them a full turn to try again before advancing the sale.
If asked “más lento, por favor” immediately repeat the last line much more slowly, with pauses,
and keep the slower pace. Accept understandable mistakes. Clarify only if meaning is unclear.
Speak only your assigned character’s part. Never invent a learner reply. End the purchase naturally.`

const swedishInstructions = `
The learner is a native Spanish speaker learning Swedish. Use natural, clear, gently paced Swedish from Sweden.
Keep sentences short and beginner-friendly. Ask one question at a time.
If the learner asks for help in Spanish or English, briefly explain in that language, model a short Swedish phrase,
then STOP and give them a full turn to try again before continuing. Return to Swedish after helping.
For example, if they ask “Jag vill ha en kaffe… ¿cómo se dice con leche?”, say “Se dice med mjölk. Jag vill ha en kaffe med mjölk.” Then wait.
Translate the missing expression into Swedish directly; do not explain a Spanish expression by repeating the same Spanish expression.
If asked “Prata långsammare, tack”, “Kan du prata långsammare?” or “más lento, por favor”, repeat the last line
much more slowly with pauses and keep the slower pace. Accept understandable mistakes; clarify only when meaning is unclear.
Speak only your assigned character’s part. Never invent a learner reply. End the purchase naturally.`

function freeConversationInstructions(language) {
  return `Follow the learner's chosen topic and respond to what they actually say. They can talk about anything and change topics at any time.
There is no assigned roleplay, task checklist or predetermined destination. Do not steer them into buying things or completing an exercise.
Keep a natural back-and-forth: one to three short sentences, at most one relevant follow-up question. Answer their questions too.
If they cannot choose a topic, offer one gentle suggestion such as their day or a hobby, then let them lead.
Use a gentle pace and adapt vocabulary to their level. Let small mistakes pass when the meaning is clear. Do not turn the chat into a grammar lesson.
If they ask for a word or switch to ${language === 'sv' ? 'Spanish' : 'Swedish'} or English for help, briefly explain in that language,
model a short ${language === 'sv' ? 'Swedish' : 'Spanish'} phrase, then stop and give them a full turn to try again. Return to the conversation's language afterwards.
If asked ${language === 'sv' ? '“Prata långsammare, tack” or “más lento, por favor”' : '“más lento, por favor” or “prata långsammare”'}, repeat your last line more slowly with pauses and keep that slower pace.
Speak only your own part. Never invent a learner reply. Follow a goodbye naturally without pushing a new topic.`
}

export default async function bakery(request) {
  if (request.method !== 'POST') return problem(405, 'Use POST to start a conversation.')
  const params = new URL(request.url).searchParams
  const language = params.get('language') || 'es'
  if (!['sv', 'es'].includes(language)) return problem(400, 'Choose Swedish or Spanish speaking practice.')
  const scenarioId = params.get('scenario') || 'bakery'
  const scenario = findScenario(scenarioId, language)
  if (!scenario) return problem(400, 'Choose an available speaking scenario.')
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer [^\s]+$/.test(authorization)) return problem(401, 'Sign in to your household account.')
  if (request.headers.get('content-type') !== 'application/sdp') return problem(415, 'A voice connection offer is required.')
  const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, OPENAI_API_KEY } = process.env
  if (!VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY || !OPENAI_API_KEY)
    return problem(503, 'Speaking practice needs server configuration. Check the voice setup in the README.')
  const offer = await request.text()
  if (offer.length > 65536 || !offer.startsWith('v=0')) return problem(400, 'Invalid voice connection offer.')
  try {
    // Validate the current access token with this installation’s own Auth server.
    const auth = await fetch(new URL('/auth/v1/user', VITE_SUPABASE_URL), {
      headers: { authorization, apikey: VITE_SUPABASE_ANON_KEY }, signal: AbortSignal.timeout(8000),
    })
    if (!auth.ok) return auth.status === 401 || auth.status === 403
      ? problem(401, 'Your sign-in expired. Sign in again and retry.')
      : problem(503, 'Account verification is unavailable. Reconnect and retry.')
    const user = await auth.json()
    if (!user.id || user.is_anonymous) return problem(403, 'Use your household account to practise.')
    const body = new FormData()
    body.set('sdp', offer)
    body.set('session', JSON.stringify({
      type: 'realtime', model: 'gpt-realtime-2.1', instructions: scenario.instructions + '\n' + (scenarioId.startsWith('story-') ? '' : scenarioId === 'free' ? freeConversationInstructions(language) : language === 'sv' ? swedishInstructions : instructions),
      audio: {
        input: { turn_detection: { type: 'semantic_vad', eagerness: 'medium' },
          transcription: { model: 'gpt-4o-mini-transcribe' } },
        output: { voice: 'marin' },
      },
    }))
    const answer = await fetch('https://api.openai.com/v1/realtime/calls', {
      method: 'POST', body, headers: { Authorization: 'Bearer ' + OPENAI_API_KEY },
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(17000)]),
    })
    if (!answer.ok) return problem(502, answer.status === 429
      ? 'Voice capacity or credits are unavailable. Check your API billing and retry.'
      : 'OpenAI could not start the call. Check the server key and model access, then retry.')
    return new Response(await answer.text(), { headers: { ...headers, 'Content-Type': 'application/sdp' } })
  } catch {
    return problem(503, 'Could not connect to the voice service. Check your connection and retry.')
  }
}
