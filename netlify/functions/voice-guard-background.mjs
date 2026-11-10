import { verify, hangup } from '../lib/ai-controls.mjs'
import { monitorVoice } from '../lib/voice-guard.mjs'

// The Lambda-compatible handler avoids coupling a long-lived worker to the
// response-streaming adapter. The -background filename sets the 15-minute mode.
export async function handler(event) {
  if (event.httpMethod !== 'POST') { console.error('voice_guard_invalid_method'); return }
  let value
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : event.body || ''
    if (raw.length > 16000) return
    value = verify(JSON.parse(raw).ticket, 'guard')
    console.info('voice_guard_verified')
    if (!/^rtc_[\w-]+$/.test(value.callId) || ![60, 180, 600].includes(value.duration) || !Number.isFinite(value.deadline)) return
    await monitorVoice(value)
  } catch {
    console.error('voice_guard_unavailable')
    if (value?.callId) await hangup(value.callId).catch(() => console.error('voice_guard_hangup_failed'))
  }
}
