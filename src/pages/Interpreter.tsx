import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useScreenAwake } from '../lib/use-screen-awake'
import TableConversation from '../components/TableConversation'
import { useAuth } from '../auth/AuthProvider'
import { isDemo } from '../lib/supabase'
import { captionBook, interpreterRequest, languages, other } from '../lib/interpreter'
import type { Caption, Lang, Pair } from '../lib/interpreter'
import { interpreterListener } from '../lib/interpreter-listener'
import { saveSpeakingPhrase } from '../lib/save-speaking-phrase'
import { localCards, saveLocalCard } from '../lib/interpreter-cards'
import type { InterpreterCard } from '../lib/interpreter-cards'

export default function Interpreter() {
  const { session } = useAuth()
  return session && <InterpreterRoom key={session.user.id} user={session.user.id} />
}

function InterpreterRoom({ user }: { user: string }) {
  const [pair, setPair] = useState<Pair>(['sv', 'es'])
  const [phase, setPhase] = useState<'ready' | 'connecting' | 'listening' | 'stopping' | 'review'>('ready')
  const [rows, setRows] = useState<Caption[]>([])
  const [error, setError] = useState('')
  const [cards, setCards] = useState<InterpreterCard[]>([])
  const [cardsError, setCardsError] = useState(false)
  const listener = useRef<ReturnType<typeof interpreterListener> | null>(null)
  const book = useRef<ReturnType<typeof captionBook> | null>(null)
  const loadCards = useCallback(() => {
    void localCards(user).then(setCards).catch(() => setCardsError(true))
  }, [user])
  useEffect(() => {
    loadCards()
    const leave = () => listener.current?.stop()
    window.addEventListener('pagehide', leave)
    return () => {
      window.removeEventListener('pagehide', leave)
      listener.current?.close()
      book.current?.close()
    }
  }, [loadCards])
  useScreenAwake(phase === 'listening')
  function listen() {
    if (listener.current || isDemo) return
    book.current?.close()
    setRows([]); setError(''); setPhase('connecting')
    book.current = captionBook(pair, setRows)
    listener.current = interpreterListener(pair, book.current,
      () => setPhase('listening'),
      message => { listener.current = null; setError(message || ''); setPhase('review') })
    void listener.current.start()
  }
  function change(which: number, value: Lang) {
    const next: Pair = [...pair]
    if (value === pair[1 - which]) next[1 - which] = pair[which]
    next[which] = value
    setPair(next)
  }
  const visible = rows.filter(r => r.original.trim()).slice().reverse()
  const timings = [...new Map(visible.filter(r => r.firstMs !== undefined).map(r => [r.parent || r.id, r.firstMs!])).values()]
  if (phase === 'connecting' || phase === 'listening' || phase === 'stopping') {
    return <TableConversation pair={pair} newestFirst={visible} phase={phase}
      onEnd={() => { setPhase('stopping'); listener.current?.stop() }}
      retry={id => book.current?.retry(id)} />
  }
  return <div className="studio-page interpreter-page">
    <Link to="/practice" className="text-link">Back to practice</Link>
    <div className="page-heading"><div><h1>Live Interpreter</h1>
      <p>Lay the phone between you, with the top edge toward your partner.</p></div></div>
    <div className="interpreter-controls">
      {pair.map((lang, i) => <label key={i}>{i === 0 ? 'Your side' : 'Partner’s side'}
        <select value={lang} disabled={rows.length > 0} onChange={e => change(i, e.target.value as Lang)}>
          {Object.entries(languages).map(([code, name]) => <option value={code} key={code}>{name}</option>)}
        </select></label>)}
    </div>
    {isDemo ? <p>Sign in to your household account to listen. <a className="text-link" href="/?demo=off">Go to sign-in</a></p> :
      <div className="interpreter-bar">
        <span role="status">{phase === 'review' ? 'Mic off · review your conversation' : 'Starting sends speech to OpenAI for captions.'}</span>
        {rows.length ? <button className="button secondary" onClick={() => {
           book.current?.close(); setRows([]); setError(''); setPhase('ready')
         }}>New conversation</button> : <button className="button primary" onClick={listen}>Start conversation</button>}
      </div>}
    {error && <p role="alert">{error}</p>}
    {phase === 'review' && timings.length > 0 && <details><summary>Caption timing</summary>
      <p>From detected speech to the first translated text on this device, in conversation order.</p>
      <p>{timings.reverse().map(ms => (ms / 1000).toFixed(1) + ' s').join(' · ')}</p>
    </details>}
    {visible.map(item => <article className="caption-turn" key={item.id}>
      <small>{item.source ? languages[other(pair, item.source)] : 'Translating'}{!item.final && ' · live'}</small>
      <p className="caption-translation" lang={item.source && other(pair, item.source)}>{item.translation || '…'}</p>
      <p className="caption-original" lang={item.source}>{item.original}</p>
      {item.error && <p role="alert">{item.error} <button className="text-link" onClick={() => book.current?.retry(item.parent || item.id)}>Retry translation</button></p>}
      {phase === 'review' && item.final && item.source && item.original === item.translatedOriginal && !item.error && <SaveTurn key={item.original + item.translation}
        item={item} pair={pair} user={user} updated={loadCards} />}
    </article>)}
    {phase === 'review' && !visible.length && <p>No captions were received.</p>}
    {cards.length > 0 && <section className="settings-panel"><h2>Practice on this device</h2>
      {cards.map(card => <details key={JSON.stringify(card)}><summary lang={card.source}>{card.original}</summary>
        <p lang={card.target}>{card.translation}</p></details>)}</section>}
    {cardsError && <p role="alert">Could not open saved practice on this device.</p>}
  </div>
}

function SaveTurn({ item, pair, user, updated }: { item: Caption; pair: Pair; user: string; updated: () => void }) {
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [pack, setPack] = useState('')
  const source = item.source!
  const target = other(pair, source)
  const words = [...new Set(item.original.match(/[\p{L}\p{M}\p{N}]+(?:[-’'][\p{L}\p{M}\p{N}]+)*/gu) || [])]
  async function save() {
    if (busy) return
    setBusy(true); setNotice('')
    try {
      const original = word || item.original
      const translation = word ? (await interpreterRequest({ action: 'translate', pair, source, text: word,
        context: [[item.original, item.translation]] })).translation : item.translation
      if (pair.includes('sv') && pair.includes('es')) {
        setPack(await saveSpeakingPhrase(user, source === 'sv' ? { sv: original, es: translation } : { es: original, sv: translation }))
        setNotice('Saved and starred')
      } else {
        await saveLocalCard({ user, source, target, original, translation })
        setNotice('Saved on this device')
        updated()
      }
      setNotice(n => n + ' · ' + original + ' / ' + translation)
    } catch { setNotice('Could not save. Reconnect and try again.') }
    finally { setBusy(false) }
  }
  return <div className="caption-save"><label>Save for practice
    <select value={word} disabled={busy} onChange={e => { setWord(e.target.value); setNotice(''); setPack('') }}>
      <option value="">Whole phrase</option>{words.map(w => <option key={w}>{w}</option>)}
    </select></label>
    <button className="button secondary" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : word ? 'Save word' : 'Save phrase'}</button>
    {notice && <p role="status">{notice} {pack && <Link className="text-link" to={'/packs/' + pack}>Open collection</Link>}</p>}
  </div>
}

