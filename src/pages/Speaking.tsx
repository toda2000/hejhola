import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { scenariosFor } from '../content/speaking-scenarios'
import type { SpeakingScenario } from '../content/speaking-scenarios'
import { recordLearning } from '../lib/learning'
import { interpreterRequest } from '../lib/interpreter'
import SyncStatus from '../components/SyncStatus'
import { useAuth } from '../auth/AuthProvider'
import { Icon } from '../components/UI'
import { bakeryCall } from '../lib/bakery-call'
import { useScreenAwake } from '../lib/use-screen-awake'
import type { Turn } from '../lib/bakery-call'
import { chooseSpeakingPhrase } from '../lib/bakery-phrase'
import type { Language } from '../lib/types'
import { saveSpeakingPhrase } from '../lib/save-speaking-phrase'
import { isDemo, supabase } from '../lib/supabase'

export default function Speaking() {
  const { profile, session } = useAuth()
  const { scenarioId } = useParams()
  if (!session || !profile?.target_language) return <Navigate to="/practice" replace />
  const language = profile.target_language
  const speakingScenarios = scenariosFor(language)
  if (!scenarioId) return <div className="studio-page">
    <Link to="/practice" className="text-link">Back to practice</Link>
    <div className="page-heading"><div><h1>Practice speaking</h1><p>A three-minute conversation in {language === 'sv' ? 'Swedish' : 'Chilean Spanish'}. Choose where to go.</p></div></div>
    <div className="speaking-scenarios">{speakingScenarios.map(s => <Link key={s.id} to={'/practice/speaking/' + s.id}>
      <h2>{s.title}</h2><strong>{s.goal}</strong><p>{s.description}</p><span>3 minutes · Beginner friendly</span>
    </Link>)}</div>
  </div>
  const scenario = speakingScenarios.find(s => s.id === scenarioId)
  return scenario ? <Conversation key={session.user.id + scenario.id + language} userId={session.user.id} scenario={scenario} language={language} /> : <Navigate to="/practice/speaking" replace />
}

function Conversation({ userId, scenario, language }: { userId: string; scenario: SpeakingScenario; language: Language }) {
  const native = language === 'sv' ? 'es' : 'sv'
  const languageName = language === 'sv' ? 'Swedish' : 'Spanish'
  const nativeName = native === 'sv' ? 'Swedish' : 'Spanish'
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
  const startedAt = useRef(0)
  const [earned, setEarned] = useState(false)
  const translation = useRef<AbortController | null>(null)
  const finish = useCallback(() => {
    if (!call.current) return false
    call.current.close()
    call.current = null
    const exchanged = turns.current.some(t => t.speaker === 'You') && turns.current.some(t => t.speaker !== 'You')
    if (exchanged) recordLearning(userId, 'speaking', scenario.id, language, turns.current.length, true,
      startedAt.current ? (Date.now() - startedAt.current) / 1000 : 0)
    return exchanged
  }, [userId, scenario.id, language])
  const end = useCallback((message = '') => {
    if (!call.current) return
    setEarned(finish())
    setDeadline(0)
    setBlockedAudio(false)
    setMeaning(chooseSpeakingPhrase(turns.current, language)?.[native] || '')
    setError(message)
    setPhase(turns.current.length || !message ? 'done' : 'ready')
  }, [finish, language, native])
  useEffect(() => {
    const leave = () => end()
    const visibility = () => { if (document.hidden) leave() }
    window.addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', visibility)
      finish()
      translation.current?.abort()
    }
  }, [end, finish])
  useEffect(() => {
    if (!deadline) return
    const timer = setInterval(() => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 500)
    return () => clearInterval(timer)
  }, [deadline])
  function start() {
    if (isDemo || call.current || !audio.current) return
    turns.current = []
    translation.current?.abort()
    setEarned(false)
    startedAt.current = 0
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
      status: setStatus, ended: end, started: () => { startedAt.current = Date.now(); setDeadline(Date.now() + 180000) },
      blockedAudio: () => setBlockedAudio(true),
      turn: turn => { turns.current.push(turn); setCaption(turn) },
    }, scenario.id, language)
    call.current = active
    void active.start()
  }
  const phrase = phase === 'done' ? chooseSpeakingPhrase(turns.current, language) : null
  const [translating, setTranslating] = useState(false)
  async function translateMeaning() {
    if (!phrase) return
    const abort = new AbortController()
    translation.current?.abort()
    translation.current = abort
    setTranslating(true)
    try {
      const result = await interpreterRequest({ action: 'translate', pair: [language, native], text: phrase[language],
        context: turns.current.slice(-4).map(t => [t.text, '']) }, abort.signal)
      if (result.source !== language || typeof result.translation !== 'string' || !result.translation.trim()) throw new Error('Translation unavailable')
      if (!abort.signal.aborted) setMeaning(result.translation)
    } catch { if (!abort.signal.aborted) setError('Could not translate. Try again or add the meaning yourself.') }
    finally { if (!abort.signal.aborted) setTranslating(false) }
  }
  async function save() {
    if (!phrase || !meaning.trim() || saving || pack) return
    setSaving(true)
    setError('')
    try { setPack(await saveSpeakingPhrase(userId, { ...phrase, [native]: meaning })) }
    catch { setError('Could not finish saving. Keep this page open, reconnect and try Save phrase again.') }
    finally { setSaving(false) }
  }
  return <div className="studio-page bakery-page">
    <Link to="/practice/speaking" className="text-link">Choose a scenario</Link>
    <div className="page-heading"><div><h1>{scenario.title}</h1>
      <p>{language === 'sv' ? 'Swedish' : 'Chilean Spanish'} · 3 minutes</p></div></div>
    <section className="settings-panel bakery-panel">
      {phase === 'ready' && <>
        <Icon name="chat" size={32} />
        <h2>{scenario.goal}</h2>
        <p>{scenario.description} The {scenario.role.toLowerCase()} will speak first.</p>
        <p>Stuck on a word? Ask in {nativeName} or English. To slow things down, say <span lang={language}>{language === 'sv' ? '“Prata långsammare, tack.”' : '“Más lento, por favor.”'}</span></p>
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
        }}>Enable partner audio</button>}
        <button className="button secondary" onClick={() => end()}>End session</button>
      </>}
      {phase === 'done' && <>
        {earned && <p role="status">Conversation completed · 15 XP</p>}
        <SyncStatus />
        <h2>{phrase ? 'A phrase from your conversation' : 'Session ended'}</h2>
        {phrase ? <>
          <blockquote lang={language}>{phrase[language]}</blockquote>
          {pack ? <><p role="status">Saved to Speaking practice and starred for review.</p>
            <Link className="button primary" to={'/packs/' + pack}>Open collection</Link>
            <Link className="text-link" to="/games/starred">Practise saved words</Link></> :
            <><label htmlFor="phrase-meaning">{nativeName} meaning</label>
            <input id="phrase-meaning" lang={native} value={meaning} placeholder={'Add a ' + nativeName + ' cue for review'} onChange={e => setMeaning(e.target.value)} disabled={saving || translating} />
            <button className="button secondary" disabled={saving || translating} onClick={() => void translateMeaning()}>{translating ? 'Translating…' : 'Translate to ' + nativeName}</button>
            <button className="button primary" disabled={saving || !meaning.trim()} onClick={() => void save()}>{saving ? 'Saving…' : 'Save phrase'}</button></>}
        </> : <p>No complete {languageName} phrase came through before the call ended.</p>}
        <button className="button secondary" disabled={saving || translating} onClick={start}>Start another conversation</button>
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
    <audio ref={audio} autoPlay />
  </div>
}
