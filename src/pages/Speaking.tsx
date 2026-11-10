import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { findScenario, scenariosFor, speakingDuration } from '../content/speaking-scenarios'
import { stories } from '../content/stories'
import { storyConversation } from '../content/story-conversations'
import { startStoryJourney } from '../lib/story-rotation'
import '../components/story-journey.css'
import type { SpeakingScenario } from '../content/speaking-scenarios'
import { recordLearning } from '../lib/learning'
import { interpreterRequest } from '../lib/interpreter'
import SyncStatus from '../components/SyncStatus'
import SpeakingRecap from '../components/SpeakingRecap'
import AiAllowance from '../components/AiAllowance'
import { speakingRequest } from '../lib/speaking-api'
import { useAuth } from '../auth/AuthProvider'
import { Icon } from '../components/UI'
import { bakeryCall } from '../lib/bakery-call'
import { useScreenAwake } from '../lib/use-screen-awake'
import type { Turn } from '../lib/bakery-call'
import { chooseSpeakingPhrase, conversationPhrases } from '../lib/bakery-phrase'
import type { Language } from '../lib/types'
import { saveSpeakingPhrase } from '../lib/save-speaking-phrase'
import { isDemo, supabase } from '../lib/supabase'

export default function Speaking() {
  const { profile, session } = useAuth()
  const { scenarioId } = useParams()
  const [search] = useSearchParams()
  if (!session || !profile?.target_language) return <Navigate to="/practice" replace />
  const requested = search.get('language')
  const language = requested === 'sv' || requested === 'es' ? requested : profile.target_language
  const speakingScenarios = scenariosFor(language)
  if (!scenarioId) return <div className="studio-page">
    <Link to="/practice" className="text-link">Back to practice</Link>
    <div className="page-heading"><div><h1>Practice speaking</h1><p>Speak {language === 'sv' ? 'Swedish' : 'Chilean Spanish'}. Chat freely or try an everyday scenario.</p></div></div>
    <div className="speaking-scenarios">{speakingScenarios.map(s => <Link key={s.id} to={'/practice/speaking/' + s.id + '?language=' + language}>
      <h2>{s.title}</h2><strong>{s.goal}</strong><p>{s.description}</p><span>{speakingDuration(s.id) / 60} minutes · Beginner friendly</span>
    </Link>)}</div>
    <Link className="text-link" to={'/practice/stories?language=' + language}>Meet a story character · Read, then talk</Link>
  </div>
  const scenario = findScenario(scenarioId, language)
  return scenario ? <Conversation key={session.user.id + scenario.id + language} userId={session.user.id} scenario={scenario} language={language} /> : <Navigate to="/practice/speaking" replace />
}

function Conversation({ userId, scenario, language }: { userId: string; scenario: SpeakingScenario; language: Language }) {
  const native = language === 'sv' ? 'es' : 'sv'
  const languageName = language === 'sv' ? 'Swedish' : 'Spanish'
  const nativeName = native === 'sv' ? 'Swedish' : 'Spanish'
  const free = scenario.id === 'free'
  const story = scenario.id.startsWith('story-') ? stories.find(s => s.id === scenario.id.slice(6)) : undefined
  const scene = story ? storyConversation(story.id) : undefined
  const pickPhrase = free || !!story
  const duration = speakingDuration(scenario.id)
  const [selectedPhrase, setSelectedPhrase] = useState('')
  const [reuse, setReuse] = useState(true)
  const [saved, setSaved] = useState<{ id: string; text: string; meaning: string }[]>([])
  const [memoryError, setMemoryError] = useState('')
  const audio = useRef<HTMLAudioElement>(null)
  const call = useRef<ReturnType<typeof bakeryCall> | null>(null)
  const turns = useRef<Turn[]>([])
  const [phase, setPhase] = useState<'ready' | 'calling' | 'done'>('ready')
  const screenMaySleep = useScreenAwake(phase === 'calling')
  const [status, setStatus] = useState('')
  const [deadline, setDeadline] = useState(0)
  const [seconds, setSeconds] = useState(duration)
  const [caption, setCaption] = useState<Turn | null>(null)
  const [error, setError] = useState('')
  const [blockedAudio, setBlockedAudio] = useState(false)
  const [meaning, setMeaning] = useState('')
  const [saving, setSaving] = useState(false)
  const [pack, setPack] = useState('')
  const startedAt = useRef(0)
  const [earned, setEarned] = useState(false)
  const translation = useRef<AbortController | null>(null)
  useEffect(() => {
    if (isDemo || phase === 'calling') return
    const abort = new AbortController()
    void speakingRequest('speaking-memory?language=' + language, undefined, abort.signal).then(data => {
      if (!abort.signal.aborted) { setSaved(data.phrases); setMemoryError('') }
    }).catch(() => { if (!abort.signal.aborted) setMemoryError('Saved phrases could not load. You can turn reuse off and practise without them.') })
    return () => abort.abort()
  }, [userId, language, phase, pack])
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
    setMeaning(pickPhrase ? '' : chooseSpeakingPhrase(turns.current, language)?.[native] || '')
    setError(message)
    setPhase(turns.current.length || !message ? 'done' : 'ready')
  }, [finish, language, native, pickPhrase])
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
    if (story) startStoryJourney(userId, language, story.id, true)
    turns.current = []
    translation.current?.abort()
    setEarned(false)
    startedAt.current = 0
    setError('')
    setPack('')
    setSelectedPhrase('')
    setCaption(null)
    setSeconds(duration)
    setStatus('Waiting for microphone permission…')
    setPhase('calling')
    const active = bakeryCall(audio.current, async () => {
      const { data, error } = await supabase.auth.getSession()
      if (error || data.session?.user.id !== userId) throw new Error('Please sign in again and retry.')
      return data.session.access_token
    }, {
      status: setStatus, ended: end, started: () => { startedAt.current = Date.now(); setDeadline(Date.now() + duration * 1000) },
      blockedAudio: () => setBlockedAudio(true),
      turn: turn => { turns.current.push(turn); setCaption(turn) },
    }, scenario.id, language, { reuse })
    call.current = active
    void active.start()
  }
  const choices = phase === 'done' && pickPhrase ? conversationPhrases(turns.current) : []
  const selected = selectedPhrase || [...choices].reverse().find(t => t.speaker === 'You')?.text || choices.at(-1)?.text
  const phrase = phase !== 'done' ? null : pickPhrase ? selected ? { sv: '', es: '', [language]: selected } : null : chooseSpeakingPhrase(turns.current, language)
  const [translating, setTranslating] = useState(false)
  async function translateMeaning() {
    if (!phrase) return
    setError('')
    const abort = new AbortController()
    translation.current?.abort()
    translation.current = abort
    setTranslating(true)
    try {
      const result = await interpreterRequest({ action: 'translate', pair: [language, native], text: phrase[language],
        context: turns.current.slice(-4).map(t => [t.text, '']) }, abort.signal)
      if (result.source !== language) {
        if (!abort.signal.aborted) setError('Choose a phrase in ' + languageName + ' from your conversation first.')
        return
      }
      if (typeof result.translation !== 'string' || !result.translation.trim()) throw new Error('Translation unavailable')
      if (!abort.signal.aborted) setMeaning(result.translation)
    } catch { if (!abort.signal.aborted) setError('Could not translate. Try again or add the meaning yourself.') }
    finally { if (!abort.signal.aborted) setTranslating(false) }
  }
  async function save() {
    if (!phrase || !meaning.trim() || saving || translating || pack) return
    setSaving(true)
    setError('')
    try { setPack(await saveSpeakingPhrase(userId, { ...phrase, [native]: meaning })) }
    catch { setError('Could not finish saving. Keep this page open, reconnect and try Save phrase again.') }
    finally { setSaving(false) }
  }
  return <div className="studio-page bakery-page">
    <Link to={story ? `/practice/stories/${story.id}?language=${language}` : '/practice/speaking?language=' + language} className="text-link">{story ? 'Back to the story' : 'Choose a conversation'}</Link>
    <div className="page-heading"><div><h1>{story ? 'Talk to ' + scene!.partner : scenario.title}</h1>
      <p>{language === 'sv' ? 'Swedish' : 'Chilean Spanish'} · {duration / 60} minutes</p></div></div>
    <section className="settings-panel bakery-panel">
      {story && phase === 'ready' && <img className="story-conversation-art"
        src={`/story-art/${story.id}/sentence-${story.illustrations.at(-1)!.afterSentence}.webp`}
        alt={story.illustrations.at(-1)!.alt} width="720" height="480" />}
      {phase === 'ready' && <>
        <Icon name="chat" size={32} />
        <h2>{scenario.goal}</h2>
        <p>{scenario.description} {story ? scene!.partner : free ? 'Your partner' : 'The ' + scenario.role.toLowerCase()} will speak first.</p>
        {story && <p>You’re joining an AI character after the story ends. There are no right answers—just a conversation.</p>}
        {free && <p>End whenever you like. The session closes automatically after 10 minutes.</p>}
        <p>Stuck on a word? Ask in {nativeName} or English. To slow things down, say <span lang={language}>{language === 'sv' ? '“Prata långsammare, tack.”' : '“Más lento, por favor.”'}</span></p>
        {isDemo ? <p>Live voice needs a household sign-in. <a className="text-link" href="/?demo=off">Go to sign-in</a></p> :
          <><div className="speaking-memory"><label><input type="checkbox" checked={reuse} onChange={e => setReuse(e.target.checked)} />Bring my saved phrases into this conversation</label>
          {reuse && saved.length > 0 && <><p>Your partner will look for natural chances to use:</p><ul>{saved.map(p => <li key={p.id}><span lang={language}>{p.text}</span></li>)}</ul></>}
          {reuse && !saved.length && !memoryError && <p>Save a phrase after a conversation to bring it into the next one.</p>}
          {reuse && memoryError && <p role="status">{memoryError}</p>}</div>
          <AiAllowance refresh={phase} />
          <p>Starting connects your microphone to OpenAI and uses API credits. Leaving the page ends the call. A spending limit may end it early.</p>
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
        {story && earned && <div className="story-keepsake">
          <img src={`/story-art/${story.id}/cover.webp`} alt="" width="64" height="86" />
          <div><strong lang={language}>{story.title[language]}</strong><p>You joined the story in {languageName}.</p><small>Keep a phrase below, then come back for another story.</small></div>
        </div>}
        {earned && <p role="status">Conversation completed · 15 XP</p>}
        <SyncStatus />
        <SpeakingRecap turns={turns.current} language={language} userId={userId} />
        <h2>{phrase ? 'A phrase from your conversation' : 'Session ended'}</h2>
        {phrase ? <>
          {pickPhrase && <label htmlFor="conversation-phrase">Choose a phrase in {languageName}
            <select id="conversation-phrase" value={selected} disabled={saving || translating} onChange={e => {
              setSelectedPhrase(e.target.value); setMeaning(''); setPack(''); setError('')
            }}>{choices.map((turn, i) => <option key={i} value={turn.text}>{turn.speaker}: {turn.text}</option>)}</select>
          </label>}
          <blockquote lang={language}>{phrase[language]}</blockquote>
          {pack ? <><p role="status">Saved to Speaking practice and starred for review.</p>
            <Link className="button primary" to={'/packs/' + pack}>Open collection</Link>
            <Link className="text-link" to="/games/starred">Practise saved words</Link></> :
            <><label htmlFor="phrase-meaning">{nativeName} meaning</label>
            <input id="phrase-meaning" lang={native} value={meaning} placeholder={'Add a ' + nativeName + ' cue for review'} onChange={e => setMeaning(e.target.value)} disabled={saving || translating} />
            <button className="button secondary" disabled={saving || translating} onClick={() => void translateMeaning()}>{translating ? 'Translating…' : 'Translate to ' + nativeName}</button>
            <button className="button primary" disabled={saving || translating || !meaning.trim()} onClick={() => void save()}>{saving ? 'Saving…' : 'Save phrase'}</button></>}
        </> : <p>No complete {languageName} phrase came through before the call ended.</p>}
        <button className="button secondary" disabled={saving || translating} onClick={start}>Start another conversation</button>
        {story && <Link className="text-link" to="/">Back to Today · Your next story</Link>}
      </>}
      {error && <p role="alert">{error}</p>}
    </section>
    <audio ref={audio} autoPlay />
  </div>
}
