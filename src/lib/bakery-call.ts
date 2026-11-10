import { findScenario, speakingDuration } from '../content/speaking-scenarios'
import type { Language } from './types'
export type Turn = { speaker: string; text: string }
type CallEvents = {
  status: (message: string) => void
  turn: (turn: Turn) => void
  started: () => void
  ended: (error?: string) => void
  blockedAudio: () => void
}

// Allocate resources only inside this explicit Start action. close() also invalidates
// pending getUserMedia and token requests which cannot themselves be cancelled.
export function bakeryCall(audio: HTMLAudioElement, token: () => Promise<string>, events: CallEvents, scenarioId = 'bakery', language: Language = 'es', options: { reuse?: boolean; retry?: string } = {}) {
  const partner = findScenario(scenarioId, language)?.role ?? 'Partner'
  const abort = new AbortController()
  let stream: MediaStream | undefined
  let peer: RTCPeerConnection | undefined
  let channel: RTCDataChannel | undefined
  let timeout: ReturnType<typeof setTimeout>
  let closed = false
  let stopTicket = '', accessToken = ''
  let duration = options.retry ? 60 : speakingDuration(scenarioId)
  function stopServer() {
    if (!stopTicket) return
    const ticket = stopTicket
    stopTicket = ''
    void fetch('/.netlify/functions/voice-stop', { method: 'POST', keepalive: true,
      headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket }),
    }).catch(() => {}) // The independent server guard is the fallback.
  }
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timeout)
    abort.abort()
    stream?.getTracks().forEach(track => track.stop())
    channel?.close()
    peer?.close()
    audio.pause()
    audio.srcObject = null
    stopServer()
  }
  function finish(message?: string) {
    if (closed) return
    close()
    events.ended(message)
  }
  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      finish('Microphone access needs HTTPS or localhost and a WebRTC-capable browser.')
      return
    }
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } })
      if (closed) { mic.getTracks().forEach(track => track.stop()); return }
      stream = mic
      events.status('Connecting…')
      timeout = setTimeout(() => finish('The partner could not connect. Check your connection and retry.'), 30000)
      const access = await token()
      accessToken = access
      if (closed) return
      peer = new RTCPeerConnection()
      peer.onconnectionstatechange = () => {
        if (['disconnected', 'failed', 'closed'].includes(peer!.connectionState)) finish('The call disconnected. You can start again.')
      }
      peer.ontrack = ({ track, streams }) => {
        if (closed) return
        audio.srcObject = streams[0] || new MediaStream([track])
        void audio.play().catch(() => { if (!closed) events.blockedAudio() })
      }
      const track = mic.getAudioTracks()[0]
      track.onended = () => finish('The microphone disconnected. Reconnect it and try again.')
      peer.addTrack(track, mic)
      channel = peer.createDataChannel('oai-events')
      channel.onclose = () => finish('The voice connection closed. You can try again.')
      channel.onerror = () => finish('The voice connection failed. You can try again.')
      channel.onopen = () => {
        if (closed) return
        clearTimeout(timeout)
        timeout = setTimeout(() => finish(), duration * 1000)
        events.started()
        events.status('Mic on · waiting for your partner')
        channel!.send(JSON.stringify({ type: 'response.create' }))
      }
      // Output transcription can arrive ahead of playback. Only keep complete,
      // uninterrupted baker turns once the output buffer has drained.
      const transcripts = new Map<string, string>()
      const played = new Set<string>()
      function publishPlayed(id: string) {
        const text = transcripts.get(id)
        if (!played.has(id) || !text) return
        events.turn({ speaker: partner, text })
        transcripts.delete(id)
        played.delete(id)
      }
      channel.onmessage = ({ data }) => {
        if (closed) return
        let event
        try { event = JSON.parse(data) } catch { return }
        switch (event.type) {
          case 'output_audio_buffer.started':
            events.status(partner + ' speaking · mic on'); break
          case 'output_audio_buffer.stopped':
            played.add(event.response_id)
            publishPlayed(event.response_id)
            events.status('Your turn · mic listening'); break
          case 'output_audio_buffer.cleared':
            transcripts.delete(event.response_id)
            events.status('Your turn · mic listening'); break
          case 'input_audio_buffer.speech_started':
            events.status('Listening to you'); break
          case 'input_audio_buffer.speech_stopped':
            events.status('Mic on · waiting for your partner'); break
          case 'conversation.item.input_audio_transcription.completed':
            if (event.transcript?.trim()) events.turn({ speaker: 'You', text: event.transcript.trim() })
            break
          case 'response.output_audio_transcript.done':
            transcripts.set(event.response_id, event.transcript?.trim())
            publishPlayed(event.response_id)
            break
          case 'response.done':
            if (event.response?.status === 'failed') finish('Your partner could not reply. Try connecting again.')
            break
          case 'error':
            finish('The voice service interrupted the call. You can try again.')
        }
      }
      const offer = await peer.createOffer()
      await peer.setLocalDescription(offer)
      if (closed) return
      const result = await fetch('/.netlify/functions/bakery?scenario=' + encodeURIComponent(scenarioId) + '&language=' + language + '&reuse=' + (options.reuse === false ? '0' : '1'), {
        method: 'POST', headers: { Authorization: 'Bearer ' + access, 'Content-Type': 'application/sdp', ...(options.retry ? { 'X-Speaking-Retry': options.retry } : {}) },
        body: offer.sdp, signal: abort.signal,
      })
      if (!result.ok || !result.headers.get('content-type')?.includes('application/sdp')) {
        const detail = await result.json().catch(() => ({}))
        throw new Error(detail.error || 'Voice server unavailable. Run Netlify Dev locally or check the deployed function.')
      }
      const sdp = await result.text()
      stopTicket = result.headers.get('x-voice-stop') || ''
      const serverDuration = Number(result.headers.get('x-voice-duration'))
      if (serverDuration > 0 && serverDuration <= duration) duration = serverDuration
      if (closed) stopServer()
      if (!closed) await peer.setRemoteDescription({ type: 'answer', sdp })
    } catch (error) {
      if (closed) return
      const name = error instanceof Error ? error.name : ''
      finish(name === 'NotAllowedError' ? 'Microphone access was denied. Allow the microphone in your browser’s site settings, then retry.'
        : name === 'NotFoundError' || name === 'NotReadableError' ? 'No microphone is available. Connect one or close the app using it, then retry.'
        : error instanceof Error && name === 'Error' ? error.message : 'Could not establish the call. Check your network and microphone, then retry.')
    }
  }
  return { start, close }
}
