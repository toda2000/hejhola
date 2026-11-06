import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { Icon } from '../components/UI'
import { bakeryCall } from '../lib/bakery-call'
import { useScreenAwake } from '../lib/use-screen-awake'
import type { Turn } from '../lib/bakery-call'
import { chooseBakeryPhrase } from '../lib/bakery-phrase'
import { saveSpeakingPhrase } from '../lib/save-speaking-phrase'
import { isDemo, supabase } from '../lib/supabase'

export default function Speaking() {
  const { profile, session } = useAuth()
  if (!session || profile?.target_language !== 'es') return <Navigate to="/practice" replace />
  return <Bakery key={session.user.id} userId={session.user.id} />
}

function Bakery({ userId }: { userId: string }) {
  const audio = useRef<HTMLAudioElement>(null)
  const call = useRef<ReturnType<typeof bakeryCall> | null>(null)
  const turns = useRef<Turn[]>([])
  const [phase, setPhase] = useState<'ready' | 'calling' | 'done'>('ready')
  const screenMaySleep = useScreenAwake(phase === 'calling')
  const [status, setStatus] = useState('')
  const [deadline, setDeadline] = useState(0)
  const [seconds, setSeconds] = useState(180)
  const [caption, setCaption] = useState<Turn | null>(null)
  const [error, setError] = useState('')
  const [blockedAudio, setBlockedAudio] = useState(false)
  const [meaning, setMeaning] = useState('')
  const [saving, setSaving] = useState(false)
  const [pack, setPack] = useState('')
  const end = useCallback((message = '') => {
    if (!call.current) return
    call.current.close()
    call.current = null
    setDeadline(0)
    setBlockedAudio(false)
    setMeaning(chooseBakeryPhrase(turns.current)?.sv || '')
    setError(message)
    setPhase(turns.current.length || !message ? 'done' : 'ready')
  }, [])
  useEffect(() => {
    const leave = () => end()
    const visibility = () => { if (document.hidden) leave() }
    window.addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', visibility)
      call.current?.close()
      call.current = null
    }
  }, [end])
  useEffect(() => {
    if (!deadline) return
    const timer = setInterval(() => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 500)
    return () => clearInterval(timer)
  }, [deadline])
  function start() {
    if (isDemo || call.current || !audio.current) return
    turns.current = []
    setError('')
    setPack('')
    setCaption(null)
    setSeconds(180)
    setStatus('Waiting for microphone permission…')
    setPhase('calling')
    const active = bakeryCall(audio.current, async () => {
      const { data, error } = await supabase.auth.getSession()
      if (error || data.session?.user.id !== userId) throw new Error('Please sign in again and retry.')
      return data.session.access_token
    }, {
      status: setStatus, ended: end, started: () => setDeadline(Date.now() + 180000),
      blockedAudio: () => setBlockedAudio(true),
      turn: turn => { turns.current.push(turn); setCaption(turn) },
    })
    call.current = active
    void active.start()
  }
  const phrase = phase === 'done' ? chooseBakeryPhrase(turns.current) : null
  async function save() {
    if (!phrase || !meaning.trim() || saving || pack) return
    setSaving(true)
    setError('')
    try { setPack(await saveSpeakingPhrase(userId, { ...phrase, sv: meaning })) }
    catch { setError('Could not finish saving. Keep this page open, reconnect and try Save phrase again.') }
    finally { setSaving(false) }
  }
  return <div className="studio-page bakery-page">
    <Link to="/practice" className="text-link">Back to practice</Link>
    <div className="page-heading"><div><h1>At the bakery</h1>
      <p>Chilean Spanish · 3 minutes</p></div></div>
    <section className="settings-panel bakery-panel">
      {phase === 'ready' && <>
        <Icon name="chat" size={32} />
        <h2>Order bread for teatime</h2>
        <p>It’s nearly teatime in Chile. Step up to the counter and order a few rolls. The baker will speak first.</p>
        <p>Stuck on a word? Ask in Swedish or English. To slow things down, say <span lang="es">“Más lento, por favor.”</span></p>
        {isDemo ? <p>Live voice needs a household sign-in. <a className="text-link" href="/?demo=off">Go to sign-in</a></p> :
          <><p>Starting connects your microphone to OpenAI and uses API credits. Leaving the page ends the call.</p>
          <button className="button primary" onClick={start}>{error ? 'Try again' : 'Start conversation'}</button></>}
      </>}
      {phase === 'calling' && <>
        <h2 role="status">{status}</h2>
        {screenMaySleep && <p role="status">Your phone may dim. Tap the screen if it starts to fade to keep the call open.</p>}
        {deadline > 0 && <p role="timer" aria-label="Time left">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')} left</p>}
        {caption && <blockquote><small>{caption.speaker}</small><br />{caption.text}</blockquote>}
        {blockedAudio && <button className="button primary" onClick={() => {
          void audio.current?.play().then(() => setBlockedAudio(false)).catch(() => end('Audio playback was blocked. Check your audio permissions and retry.'))
        }}>Enable baker audio</button>}
        <button className="button secondary" onClick={() => end()}>End session</button>
      </>}
      {phase === 'done' && <>
        <h2>{phrase ? 'A phrase from your conversation' : 'Session ended'}</h2>
        {phrase ? <>
          <blockquote lang="es">{phrase.es}</blockquote>
          {pack ? <><p role="status">Saved to Speaking practice and starred for review.</p>
            <Link className="button primary" to={'/packs/' + pack}>Open collection</Link>
            <Link className="text-link" to="/games/starred">Practise saved words</Link></> :
            <><label htmlFor="phrase-meaning">Swedish meaning</label>
            <input id="phrase-meaning" value={meaning} placeholder="Add a Swedish cue for review" onChange={e => setMeaning(e.target.value)} disabled={saving} />
            <button className="button primary" disabled={saving || !meaning.trim()} onClick={() => void save()}>{saving ? 'Saving…' : 'Save phrase'}</button></>}
        </> : <p>No complete Spanish phrase came through before the call ended.</p>}
        <button className="button secondary" disabled={saving} onClick={start}>Start another conversation</button>
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
    <audio ref={audio} autoPlay />
  </div>
}
