import { supabase } from './supabase'

export async function speakingRequest(path: string, body?: unknown, signal?: AbortSignal) {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sign in to practise speaking.')
  const result = await fetch('/.netlify/functions/' + path, {
    method: body === undefined ? 'GET' : 'POST', signal,
    headers: { authorization: 'Bearer ' + data.session.access_token, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const value = await result.json().catch(() => ({}))
  if (!result.ok) throw new Error(value.error || 'Speaking practice is unavailable. Please try again.')
  return value
}
