import { supabase } from './supabase'
import { captionBook, interpreterRequest } from './interpreter'
import type { Pair } from './interpreter'

export function interpreterListener(pair: Pair, book: ReturnType<typeof captionBook>,
  ready: () => void, ended: (reason?: string) => void) {
  const abort = new AbortController()
  let ctx: AudioContext | undefined, mic: MediaStream | undefined, socket: RTCDataChannel | undefined, peer: RTCPeerConnection | undefined
  let node: AudioWorkletNode | undefined, timer: ReturnType<typeof setTimeout>
  let stopTicket = '', accessToken = ''
  function stopServer() {
    if (!stopTicket) return
    const ticket = stopTicket; stopTicket = ''
    void fetch('/.netlify/functions/voice-stop', { method: 'POST', keepalive: true,
      headers: { authorization: 'Bearer ' + accessToken, 'content-type': 'application/json' },
      body: JSON.stringify({ ticket }),
    }).catch(() => {})
  }
  let closed = false, stopping = false, speaking = false, sessionReady = false
  let quiet = 0, samples = 0, commits = 0, completed = 0, noise = 0.001
  const preroll: Int16Array[] = []

  function releaseMic() {
    if (node) { node.port.onmessage = null; node.disconnect() }
    mic?.getTracks().forEach(track => track.stop())
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
  }
  function close() {
    if (closed) return
    closed = true
    abort.abort()
    clearTimeout(timer)
    releaseMic()
    socket?.close()
    peer?.close()
    stopServer()
  }
  function finish(reason?: string) {
    if (closed) return
    close()
    book.finish()
    ended(reason)
  }
  function send(data: object) { socket!.send(JSON.stringify(data)) }
  function append(frame: Int16Array) {
    const bytes = new Uint8Array(frame.buffer, frame.byteOffset, frame.byteLength)
    send({ type: 'input_audio_buffer.append', audio: btoa(String.fromCharCode(...bytes)) })
    samples += frame.length
  }
  function commit() {
    if (!speaking) return
    // OpenAI requires at least 100 ms for a committed buffer.
    if (samples < 2400) append(new Int16Array(2400 - samples))
    send({ type: 'input_audio_buffer.commit' })
    commits++
    speaking = false
    samples = 0
    quiet = 0
  }
  function audioFrame(frame: Int16Array) {
    if (closed || stopping || !sessionReady || socket?.readyState !== 'open') return
    if (socket.bufferedAmount > 512000) { finish('The network fell behind. Reconnect and listen again.'); return }
    let sum = 0
    for (const sample of frame) sum += (sample / 32768) ** 2
    const level = Math.sqrt(sum / frame.length)
    const voiced = level > Math.max(0.004, Math.min(0.035, noise * 3.2))
    if (!speaking) {
      if (!voiced) noise = 0.985 * noise + 0.015 * level
      preroll.push(frame)
      if (preroll.length > 7) preroll.shift()
      if (!voiced) return
      speaking = true
      book.started(performance.now())
      for (const pre of preroll) append(pre)
      preroll.length = 0
    } else append(frame)
    quiet = voiced ? 0 : quiet + frame.length / 24000
    if (quiet >= 0.9 || samples >= 24000 * 35) commit()
  }
  async function start() {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) throw new Error('Open on HTTPS or localhost in a browser with microphone support.')
      ctx = new AudioContext({ sampleRate: 24000 })
      await ctx.resume()
      if (closed) return
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true } })
      if (closed) { stream.getTracks().forEach(track => track.stop()); return }
      mic = stream
      mic.getAudioTracks()[0].onended = () => finish('Microphone disconnected. Reconnect and listen again.')
      timer = setTimeout(() => finish('The transcription service did not connect. Try starting the conversation again.'), 25000)
      await ctx.audioWorklet.addModule('/interpreter-mic.js')
      if (closed) return
      node = new AudioWorkletNode(ctx, 'interpreter-mic')
      node.port.onmessage = e => audioFrame(e.data)
      ctx.createMediaStreamSource(mic).connect(node)
      node.connect(ctx.destination) // Worklet writes no output samples.
      peer = new RTCPeerConnection()
      // PCM travels only over the data channel; no microphone RTP track, so the
      // existing local VAD/preroll still feeds exactly one transcription stream.
      peer.addTransceiver('audio', { direction: 'recvonly' })
      socket = peer.createDataChannel('oai-events')
      socket.onopen = () => {
        if (!closed && !sessionReady) { clearTimeout(timer); sessionReady = true; timer = setTimeout(() => stop(), 10 * 60 * 1000); ready() }
      }
      peer.onconnectionstatechange = () => {
        if (peer && ['failed', 'disconnected', 'closed'].includes(peer.connectionState)) finish('Transcription disconnected. Your captions are below.')
      }
      socket.onmessage = ({ data }) => {
        if (closed) return
        let event
        try { event = JSON.parse(data) } catch { return }
        switch (event.type) {
          case 'input_audio_buffer.committed':
            book.committed(event.item_id, event.previous_item_id); break
          case 'conversation.item.input_audio_transcription.delta':
            book.update(event.item_id, event.delta, false); break
          case 'conversation.item.input_audio_transcription.completed':
            book.update(event.item_id, event.transcript, true)
            completed++
            if (stopping && completed >= commits) finish()
            break
          case 'conversation.item.input_audio_transcription.failed':
          case 'error': finish('Transcription was interrupted. Review the captions or listen again.'); break
        }
      }
      socket.onerror = () => finish('Could not reach live transcription. Check model access and connection, then retry.')
      socket.onclose = () => finish('Transcription disconnected. Your captions are below.')
      await peer.setLocalDescription(await peer.createOffer())
      const { data } = await supabase.auth.getSession()
      accessToken = data.session?.access_token || ''
      if (closed) return
      const result = await interpreterRequest({ action: 'listen', pair, sdp: peer.localDescription!.sdp }, abort.signal)
      stopTicket = result.ticket
      if (closed) { stopServer(); return }
      await peer.setRemoteDescription({ type: 'answer', sdp: result.sdp })
    } catch (e) {
      finish(e instanceof Error && e.name === 'NotAllowedError' ? 'Microphone access was denied. Allow it in site settings, then tap Start conversation.'
        : e instanceof Error ? e.message : 'Could not connect the microphone.')
    }
  }
  function stop() {
    if (closed || stopping) return
    stopping = true
    releaseMic()
    if (socket?.readyState !== 'open' || !sessionReady) { finish(); return }
    commit()
    if (completed >= commits) { finish(); return }
    clearTimeout(timer)
    timer = setTimeout(() => finish('The last caption may be incomplete.'), 4500)
  }
  return { start, stop, close }
}

