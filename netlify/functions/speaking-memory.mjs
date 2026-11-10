import { account, savedPhrases, json, failure } from '../lib/ai-controls.mjs'

export default async function handler(request) {
  if (request.method !== 'GET') return json(405, { error: 'Use GET.' })
  const language = new URL(request.url).searchParams.get('language')
  if (!['sv', 'es'].includes(language)) return json(400, { error: 'Choose Swedish or Spanish.' })
  try { return json(200, { phrases: await savedPhrases(await account(request), language) }) }
  catch (error) { return failure(error) }
}
