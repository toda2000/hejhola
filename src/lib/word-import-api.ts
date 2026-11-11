import { supabase } from './supabase'

// One paid request per batch. The server checks sign-in and the shared allowance.
export async function requestTranslations(from: 'sv' | 'es', words: string[], signal?: AbortSignal): Promise<string[]> {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sign in again to get suggestions.')
  const result = await fetch('/.netlify/functions/translate-words', {
    method: 'POST', signal,
    headers: { authorization: 'Bearer ' + data.session.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, words }),
  })
  const value = await result.json().catch(() => ({}))
  if (!result.ok || !Array.isArray(value.translations))
    throw new Error(value.error || 'Suggestions are unavailable right now. You can still type the translations yourself.')
  return value.translations
}
