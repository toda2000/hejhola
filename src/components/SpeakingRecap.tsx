import { useEffect, useRef, useState } from 'react'
import { speakingRequest } from '../lib/speaking-api'
import { bakeryCall } from '../lib/bakery-call'
import type { Turn } from '../lib/bakery-call'
import type { Language } from '../lib/types'
import { supabase } from '../lib/supabase'
import AiAllowance from './AiAllowance'
import { useScreenAwake } from '../lib/use-screen-awake'
import './speaking-recap.css'

type Correction = { quote: string; better: string; explanation: string; retry: string }
type Recap = { success: { quote: string; explanation: string; retry: string }; corrections: Correction[] }

export default function SpeakingRecap({ turns, language, userId }: { turns: Turn[]; language: Language; userId: string }) {
  const [recap, setRecap] = useState<Recap>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState<Turn[]>([])
  const [target, setTarget] = useState('')
  const [status, setStatus] = useState('')
  const [retrying, setRetrying] = useState(false)
  const screenMaySleep = useScreenAwake(retrying)
  const [blocked, setBlocked] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const audio = useRef<HTMLAudioElement>(null)
  const call = useRef<ReturnType<typeof bakeryCall> | null>(null)
  const retryTurns = useRef<Turn[]>([])
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    const leave = () => {
      call.current?.close(); call.current = null
      if (mounted.current) setRetrying(false)
    }
    const visibility = () => { if (document.hidden) leave() }
    window.addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      mounted.current = false; abort.current?.abort(); leave()
      window.removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  async function review(source: Turn[]) {
    if (busy || retrying) return
    setBusy(true); setError('')
    const controller = new AbortController()
    abort.current?.abort(); abort.current = controller
    try {
      // Limit to recent complete turns; retain real speaker attribution.
      const selected = source.slice(-30).map(t => ({ speaker: t.speaker === 'You' ? 'You' : 'Partner', text: t.text }))
      const value = await speakingRequest('speaking-recap', { language, turns: selected }, controller.signal)
      if (!controller.signal.aborted) setRecap(value)
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not prepare your recap.') }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }
  function stop(message = '') {
    call.current?.close(); call.current = null
    setRetrying(false); setBlocked(false); setError(message)
    setAttempt([...retryTurns.current])
  }
  function retry(text: string, ticket: string) {
    if (call.current || busy || !audio.current) return
    setTarget(text); setError(''); setAttempt([]); retryTurns.current = []
    setRetrying(true); setStatus('Waiting for microphone permission…')
    call.current = bakeryCall(audio.current, async () => {
      const { data } = await supabase.auth.getSession()
      if (data.session?.user.id !== userId) throw new Error('Sign in again to retry.')
      return data.session.access_token
    }, {
      status: setStatus, started: () => {}, ended: stop, blockedAudio: () => setBlocked(true),
      turn: turn => {
        retryTurns.current.push(turn); setAttempt([...retryTurns.current])
        if (turn.speaker !== 'You' && retryTurns.current.some(t => t.speaker === 'You')) stop()
      },
    }, 'bakery', language, { retry: ticket, reuse: false })
    void call.current.start()
  }
  const canReview = turns.some(t => t.speaker === 'You') && turns.some(t => t.speaker !== 'You')
  if (!canReview) return null
  return <section className="speaking-recap" aria-labelledby="speaking-recap-heading">
    <p className="recap-eyebrow">A little better next time</p>
    <h2 id="speaking-recap-heading">Your speaking recap</h2>
    <p>One thing you communicated and up to two useful fixes. Based on the transcript, which can mishear you—not a pronunciation score.</p>
    {!recap && <button className="button primary" disabled={busy} onClick={() => void review(turns)}>{busy ? 'Looking at your words…' : 'Get my recap'}</button>}
    {recap && <>
      <h3>You got this across</h3>
      <blockquote lang={language}>{recap.success.quote}</blockquote>
      <p lang={language === 'sv' ? 'es' : 'sv'}>{recap.success.explanation}</p>
      {recap.corrections.map((c, i) => <div className="recap-correction" key={c.quote + i}>
        <h3>{i === 0 ? 'Try this next time' : 'One more small fix'}</h3>
        <div className="recap-comparison"><div><small>You said</small><p lang={language}>{c.quote}</p></div>
          <div><small>Try saying</small><p lang={language}>{c.better}</p></div></div>
        <p lang={language === 'sv' ? 'es' : 'sv'}>{c.explanation}</p>
        <button className="button secondary" disabled={retrying || busy} onClick={() => retry(c.better, c.retry)}>Try saying it again{i ? ' · ' + (i + 1) : ''}</button>
      </div>)}
      {!recap.corrections.length && <><p>No clear correction needed in this short exchange.</p>
        <button className="button secondary" disabled={retrying || busy} onClick={() => retry(recap.success.quote, recap.success.retry)}>Say it once more</button></>}
      <p className="recap-note">A retry opens your microphone for up to one minute and uses the shared allowance.</p>
    </>}
    {(retrying || attempt.length > 0) && <div className="recap-retry">
      <h3>One quick retry</h3><p lang={language}>{target}</p>
      {retrying && <><p role="status">{status}</p>
        {screenMaySleep && <p role="status">Keep this screen open while you retry; your browser could not keep it awake.</p>}
        {blocked && <button className="button secondary" onClick={() => void audio.current?.play().then(() => setBlocked(false)).catch(() => stop('Audio could not play. Check your browser permissions.'))}>Enable partner audio</button>}
        <button className="button secondary" onClick={() => stop()}>End retry</button></>}
      {attempt.filter(t => t.speaker === 'You').map((t, i) => <blockquote key={i} lang={language}><small>Your retry</small><br />{t.text}</blockquote>)}
      {!retrying && attempt.some(t => t.speaker === 'You') && attempt.some(t => t.speaker !== 'You') &&
        <button className="button secondary" disabled={busy} onClick={() => void review(attempt)}>{busy ? 'Reviewing…' : 'Review my retry'}</button>}
    </div>}
    {error && <p role="alert">{error}</p>}
    <AiAllowance refresh={String(busy) + String(retrying)} />
    <audio ref={audio} autoPlay playsInline />
  </section>
}
