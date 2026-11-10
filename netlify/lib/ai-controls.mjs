import { createHmac, timingSafeEqual, randomBytes, createHash } from 'node:crypto'

export class AppError extends Error {
  constructor(status, message) { super(message); this.status = status }
}
export const json = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
export const failure = error => json(error instanceof AppError ? error.status : 503,
  { error: error instanceof AppError ? error.message : 'The service is unavailable. Please try again later.' })

export async function account(request) {
  const authorization = request.headers.get('authorization') || ''
  if (!/^Bearer \S+$/.test(authorization)) throw new AppError(401, 'Sign in to your household account.')
  const { VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, OPENAI_API_KEY } = process.env
  if (!VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY || !OPENAI_API_KEY) throw new AppError(503, 'AI practice needs server configuration.')
  const response = await fetch(new URL('/auth/v1/user', VITE_SUPABASE_URL), {
    headers: { authorization, apikey: VITE_SUPABASE_ANON_KEY }, signal: AbortSignal.timeout(7000),
  })
  if (!response.ok) throw new AppError(response.status === 401 || response.status === 403 ? 401 : 503, 'Could not verify sign-in. Reconnect or sign in again.')
  const user = await response.json()
  if (!user.id || user.is_anonymous) throw new AppError(403, 'Use your household account.')
  return { id: user.id, authorization }
}

export async function database(path, authorization, body) {
  const response = await fetch(new URL('/rest/v1/' + path, process.env.VITE_SUPABASE_URL), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { authorization, apikey: process.env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(6000),
  })
  if (!response.ok) throw new AppError(503, 'Could not check the shared allowance. No new AI request was started.')
  return response.json()
}
export async function reserve(authorization, kind) {
  // This capability stays between server functions. The browser cannot forge
  // watchdog readiness, even though it can call the authenticated budget RPC.
  const guardSecret = randomBytes(32).toString('hex')
  const result = await database('rpc/reserve_ai_budget', authorization, {
    p_kind: kind, p_guard_hash: createHash('sha256').update(guardSecret).digest('hex'),
  })
  if (!result.allowed) throw new AppError(429, result.reason === 'busy'
    ? 'A voice session is already starting. Wait a moment and try again.'
    : 'Today’s shared AI allowance is used up. It resets at midnight UTC. Saved words and stories are still available.')
  return { ...result, guardSecret }
}

// Domain-separated signatures: a retry token cannot become a call-control ticket.
export function sign(value, purpose) {
  const data = Buffer.from(JSON.stringify(value)).toString('base64url')
  const mac = createHmac('sha256', process.env.OPENAI_API_KEY).update(purpose + ':' + data).digest('base64url')
  return data + '.' + mac
}
export function verify(ticket, purpose) {
  if (typeof ticket !== 'string' || ticket.length > 12000) throw new AppError(400, 'Invalid practice request.')
  const [data, mac, extra] = ticket.split('.')
  const expected = createHmac('sha256', process.env.OPENAI_API_KEY).update(purpose + ':' + data).digest('base64url')
  if (extra || !mac || mac.length !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) throw new AppError(403, 'This practice request has expired. Start again.')
  let value
  try { value = JSON.parse(Buffer.from(data, 'base64url').toString()) } catch { throw new AppError(400, 'Invalid practice request.') }
  if (!Number.isFinite(value.expires) || value.expires < Date.now()) throw new AppError(403, 'This practice request has expired. Start again.')
  return value
}

export async function savedPhrases(user, language) {
  const packs = await database('packs?select=id&owner_id=eq.' + encodeURIComponent(user.id) + '&slug=eq.speaking-' + encodeURIComponent(user.id) + '&limit=1', user.authorization)
  if (!packs.length) return []
  const active = await database('user_pack_state?select=active&user_id=eq.' + encodeURIComponent(user.id) + '&pack_id=eq.' + packs[0].id, user.authorization)
  if (!active.some(row => row.active === true)) return []
  const words = await database('words?select=id,sv,es&pack_id=eq.' + packs[0].id + '&order=created_at.desc,id&limit=12', user.authorization)
  return words.filter(w => typeof w[language] === 'string' && w[language].trim() && w[language].length <= 240)
    .slice(0, 3).map(w => ({ id: w.id, text: w[language], meaning: w[language === 'sv' ? 'es' : 'sv']?.slice(0, 240) || '' }))
}

export async function hangup(callId) {
  if (!/^rtc_[\w-]+$/.test(callId)) throw new Error('Invalid call')
  const response = await fetch('https://api.openai.com/v1/realtime/calls/' + callId + '/hangup', {
    method: 'POST', headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY }, signal: AbortSignal.timeout(5000),
  })
  if (!response.ok && response.status !== 404 && response.status !== 409) throw new Error('Call termination failed')
}
