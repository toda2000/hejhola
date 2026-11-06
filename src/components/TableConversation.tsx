import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Caption, Lang, Pair } from '../lib/interpreter'

type LivePhase = 'connecting' | 'listening' | 'stopping'
const copy = {
  sv: { language: 'Svenska', connecting: 'Ansluter…', listening: 'Mikrofon på', stopping: 'Avslutar…', end: 'Avsluta', waiting: 'Här ser du vad din partner säger.', retry: 'Försök översätta igen' },
  es: { language: 'Español', connecting: 'Conectando…', listening: 'Micrófono activo', stopping: 'Terminando…', end: 'Terminar', waiting: 'Aquí verás lo que dice tu pareja.', retry: 'Reintentar traducción' },
  en: { language: 'English', connecting: 'Connecting…', listening: 'Mic on', stopping: 'Finishing…', end: 'End', waiting: 'Your partner’s words will appear here.', retry: 'Retry translation' },
  fr: { language: 'Français', connecting: 'Connexion…', listening: 'Micro actif', stopping: 'Fin en cours…', end: 'Terminer', waiting: 'Les paroles de votre partenaire apparaîtront ici.', retry: 'Réessayer la traduction' },
  de: { language: 'Deutsch', connecting: 'Verbindung läuft…', listening: 'Mikrofon an', stopping: 'Wird beendet…', end: 'Beenden', waiting: 'Hier liest du, was dein Gegenüber sagt.', retry: 'Übersetzung erneut versuchen' },
}

interface SeatProps {
  language: Lang
  caption?: Caption
  error?: Caption
  phase: LivePhase
  onEnd: () => void
  retry: (id: string) => void
}
function Seat({ language, caption, error, phase, onEnd, retry }: SeatProps) {
  const label = copy[language]
  const scroll = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const last = useRef<string>(undefined)
  useLayoutEffect(() => {
    const view = scroll.current
    if (view && (last.current !== caption?.id || follow.current)) {
      view.scrollTop = view.scrollHeight
      follow.current = true
    }
    last.current = caption?.id
  }, [caption?.id, caption?.translation, caption?.original])
  return <section className="table-seat" lang={language} aria-label={label.language}>
    <header className="seat-header">
      <div><h2>{label.language}</h2><p role="status">{label[phase]}</p></div>
      <button type="button" className="seat-end" onClick={onEnd} disabled={phase === 'stopping'}>
        <span aria-hidden="true" />{label.end}
      </button>
    </header>
    <div className="seat-scroll" ref={scroll} onScroll={e => {
      const view = e.currentTarget
      follow.current = view.scrollHeight - view.scrollTop - view.clientHeight < 24
    }}>
      {caption ? <>
        <p className="caption-translation" aria-live="polite">{caption.translation}</p>
        <p className="caption-original" lang={caption.source}>{caption.original}</p>
      </> : <p className="seat-waiting">{label.waiting}</p>}
      {error && <button type="button" className="text-link" onClick={() => retry(error.parent || error.id)}>{label.retry}</button>}
    </div>
  </section>
}

export default function TableConversation({ pair, newestFirst, phase, onEnd, retry }: {
  pair: Pair; newestFirst: Caption[]; phase: LivePhase; onEnd: () => void; retry: (id: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} className="table-dialog" aria-label="Face-to-face conversation" onCancel={e => {
    e.preventDefault()
    if (phase !== 'stopping') onEnd()
  }}>
    <div className="table-seats">
      {([1, 0] as const).map(i => {
        const incoming = newestFirst.find(c => c.source === pair[1 - i] && c.translation)
        const latest = newestFirst.find(c => !c.source || c.source === pair[1 - i])
        return <Seat key={pair[i]} language={pair[i]} caption={incoming} phase={phase} onEnd={onEnd}
          error={latest?.error ? latest : undefined} retry={retry} />
      })}
    </div>
  </dialog>
}
