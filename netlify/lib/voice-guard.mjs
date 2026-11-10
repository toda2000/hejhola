import WebSocket from 'ws'
import { database, hangup, sign, AppError } from './ai-controls.mjs'

// Worst-rate accounting deliberately ignores cache discounts. USD per token.
export function voiceCost(usage) {
  if (!usage || !Number.isFinite(usage.input_tokens) || !Number.isFinite(usage.output_tokens)) throw new Error('Missing voice usage')
  return (usage.input_tokens * 32 + usage.output_tokens * 64) / 1000000
}

export function guardOrigin(context) {
  // Netlify's URL points to production even in a draft. DEPLOY_URL is only a
  // build variable. The platform context identifies this exact deployed worker.
  if (context?.deploy?.id && context?.site?.name) {
    if (!/^[a-f0-9]{24}$/.test(context.deploy.id) || !/^[a-z0-9-]+$/.test(context.site.name)) throw new AppError(503, 'Invalid voice deployment.')
    return `https://${context.deploy.id}--${context.site.name}.netlify.app`
  }
  const configured = process.env.DEPLOY_URL
  if (!configured || !/^https:\/\/[a-z0-9-]+\.netlify\.app$/.test(configured)) throw new AppError(503, 'Voice spending protection is not configured.')
  return configured
}

export async function startGuard(request, user, callId, lease, duration, mode = 'realtime', context) {
  const ticket = sign({ callId, id: lease.id, authorization: user.authorization, cents: lease.cents,
    guardSecret: lease.guardSecret, mode, duration, deadline: Date.now() + duration * 1000, expires: Date.now() + 25000 }, 'guard')
  // Never use a user-controlled Host or forwarded header to send the access token.
  const base = guardOrigin(context)
  const started = await fetch(new URL('/.netlify/functions/voice-guard-background', base), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ticket }), signal: AbortSignal.timeout(5000),
  })
  if (started.status !== 202) throw new Error('Voice guard not accepted')
  for (let i = 0; i < 16; i++) {
    if (request.signal.aborted) throw new Error('Cancelled')
    if (await database('rpc/ai_guard_state', user.authorization, { p_id: lease.id, p_secret: lease.guardSecret }) === 2) return
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  throw new AppError(503, 'Voice spending protection could not connect. Please try again later.')
}

export async function monitorVoice(value, Socket = WebSocket) {
  const { callId, id, authorization, duration, cents, guardSecret, mode = 'realtime', deadline } = value
  const state = next => database('rpc/ai_guard_state', authorization, { p_id: id, p_secret: guardSecret, p_next: next })
  const prior = await state(1)
  if (prior !== 0) return // Netlify may redeliver a background invocation.
  const ws = new Socket('wss://api.openai.com/v1/realtime?call_id=' + encodeURIComponent(callId), {
    headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY }, handshakeTimeout: 7000,
  })
  let cost = 0, stopping = false
  const seen = new Set()
  await new Promise(resolve => {
    const end = async () => {
      if (stopping) return
      stopping = true
      clearTimeout(timer)
      // Disconnect the provider call even if the browser or sideband disappeared.
      for (let attempt = 0; attempt < 3; attempt++) {
        try { await hangup(callId); console.info('voice_guard_hung_up'); break } catch { if (attempt === 2) console.error('voice_guard_hangup_failed') }
      }
      ws.close()
      await state(3).catch(() => {})
      resolve()
    }
    const timer = setTimeout(() => void end(), Math.max(0, Math.min(duration * 1000, 600000, deadline - Date.now())))
    ws.on('open', () => {
      void state(2).then(() => console.info('voice_guard_ready')).catch(() => end())
    })
    ws.on('message', raw => {
      let event
      try { event = JSON.parse(raw.toString()) } catch { void end(); return }
      // A browser session.update must not silently replace the reserved model.
      if (event.type === 'session.updated' || event.type === 'session.created') {
        const s = event.session
        if (mode === 'transcription' ? s?.type !== 'transcription' || s?.audio?.input?.transcription?.model !== 'gpt-live-transcribe'
          : s?.model !== 'gpt-realtime-2.1' || s?.max_output_tokens !== 512) void end()
      }
      if (event.type === 'response.done' && !seen.has(event.response?.id)) {
        seen.add(event.response?.id)
        try { cost += voiceCost(event.response.usage) } catch { void end(); return }
        // Leave room for one in-flight bounded reply plus input transcription.
        if (mode === 'transcription' || cost >= cents / 100 - 0.20) void end()
      }
      if (event.type === 'error') void end()
    })
    ws.on('error', () => void end())
    ws.on('close', () => void end())
  })
}
