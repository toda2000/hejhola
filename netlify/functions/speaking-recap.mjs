import { account, reserve, sign, json, failure, AppError } from '../lib/ai-controls.mjs'
import { validateTurns, validateRecap, recapMessages, recapSchema } from '../lib/speaking-feedback.mjs'

export default async function handler(request) {
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' })
  try {
    const raw = await request.text()
    if (raw.length > 18000) throw new AppError(413, 'Choose a shorter conversation for feedback.')
    let args
    try { args = JSON.parse(raw) } catch { throw new AppError(400, 'Invalid recap request.') }
    if (!['sv', 'es'].includes(args?.language)) throw new AppError(400, 'Choose Swedish or Spanish.')
    const turns = validateTurns(args.turns)
    const body = JSON.stringify({ model: 'gpt-4.1', temperature: 0, store: false, max_completion_tokens: 1200,
      messages: recapMessages(args.language, turns),
      response_format: { type: 'json_schema', json_schema: { name: 'speaking_recap', strict: true, schema: recapSchema } },
    })
    // UTF-8 bytes upper-bound text tokens, including schema and prompt overhead.
    // 20k input tokens + 1200 output at $2/$8 per million fits the 6-cent reserve.
    if (Buffer.byteLength(body, 'utf8') > 20000) throw new AppError(413, 'Choose a shorter conversation for feedback.')
    const user = await account(request)
    await reserve(user.authorization, 'recap')
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(18000)]),
      body,
    })
    if (!response.ok) throw new AppError(502, 'Speaking feedback is unavailable. You can still save a phrase below.')
    const data = await response.json()
    if (data.choices?.[0]?.finish_reason !== 'stop') throw new AppError(502, 'The recap was incomplete. Please try again later.')
    const recap = validateRecap(JSON.parse(data.choices[0].message.content), turns)
    return json(200, { ...recap, success: { ...recap.success, retry: sign({ user: user.id, language: args.language, target: recap.success.quote, expires: Date.now() + 86400000 }, 'retry') }, corrections: recap.corrections.map(c => ({ ...c,
      retry: sign({ user: user.id, language: args.language, target: c.better, expires: Date.now() + 86400000 }, 'retry'),
    })) })
  } catch (error) { return failure(error) }
}
