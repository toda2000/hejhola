import { account, reserve, json, failure, AppError } from '../lib/ai-controls.mjs'
import { validateWords, validateTranslations, translationMessages, translationSchema } from '../lib/word-translation.mjs'

// Suggests translations for a pasted word list. Nothing is saved here: the
// browser shows the suggestions for the learner to correct before importing.
export default async function handler(request) {
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' })
  try {
    const raw = await request.text()
    if (raw.length > 8000) throw new AppError(413, 'Send a shorter list.')
    let args
    try { args = JSON.parse(raw) } catch { throw new AppError(400, 'Invalid request.') }
    if (!['sv', 'es'].includes(args?.from)) throw new AppError(400, 'Choose Swedish or Spanish.')
    const words = validateWords(args.words)
    // Same model and the same request and output bounds as an interpreter
    // translation, so it uses that operation's existing 2-cent reservation.
    const body = JSON.stringify({ model: 'gpt-4.1-mini', temperature: 0, store: false, max_completion_tokens: 2000,
      messages: translationMessages(args.from, words),
      response_format: { type: 'json_schema', json_schema: { name: 'word_translations', strict: true, schema: translationSchema } },
    })
    if (Buffer.byteLength(body, 'utf8') > 35000) throw new AppError(413, 'Send a shorter list.')
    const user = await account(request)
    await reserve(user.authorization, 'translate')
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(18000)]),
      body,
    })
    if (!response.ok) throw new AppError(502, 'Suggestions are unavailable right now. You can still type the translations yourself.')
    const data = await response.json()
    if (data.choices?.[0]?.finish_reason !== 'stop') throw new AppError(502, 'The suggestions were incomplete. Try a shorter list.')
    let parsed
    try { parsed = JSON.parse(data.choices[0].message.content) } catch { throw new AppError(502, 'The suggestions could not be read. Please try again.') }
    return json(200, { translations: validateTranslations(parsed, words) })
  } catch (error) { return failure(error) }
}
