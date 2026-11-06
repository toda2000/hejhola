import { useEffect, useRef, useState } from 'react'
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
  captions: Caption[]
  error?: Caption
  phase: LivePhase
  onEnd: () => void
  retry: (id: string) => void
}
const reading = {
  sv: { dismiss: 'Tryck när du har läst klart', live: 'Översätter…', unread: 'Olästa' },
  es: { dismiss: 'Toca cuando termines de leer', live: 'Traduciendo…', unread: 'Sin leer' },
  en: { dismiss: 'Tap when you’ve finished reading', live: 'Translating…', unread: 'Unread' },
  fr: { dismiss: 'Touchez après lecture', live: 'Traduction…', unread: 'À lire' },
  de: { dismiss: 'Nach dem Lesen antippen', live: 'Wird übersetzt…', unread: 'Ungelesen' },
}

function Seat({ language, captions, error, phase, onEnd, retry }: SeatProps) {
  const label = copy[language]
  const [read, setRead] = useState<Set<string>>(() => new Set())
  const unread = captions.filter(c => !read.has(c.id))
  const labels = reading[language]
  return <section className="table-seat" lang={language} aria-label={label.language}>
    <header className="seat-header">
      <div><h2>{label.language}</h2><p role="status">{label[phase]}{unread.length > 1 && ' · ' + labels.unread + ': ' + unread.length}</p></div>
      <button type="button" className="seat-end" onClick={onEnd} disabled={phase === 'stopping'}>
        <span aria-hidden="true" />{label.end}
      </button>
    </header>
    <div className="seat-scroll">
      {unread.map(caption => {
        const settled = caption.final && !caption.error && caption.original === caption.translatedOriginal
        const content = <>
          <span className="caption-translation">{caption.translation}</span>
          <span className="caption-original" lang={caption.source}>{caption.original}</span>
          <small>{settled ? labels.dismiss : labels.live}</small>
        </>
        return <div key={caption.id} className="seat-entry" aria-live="polite">
          <button type="button" className="seat-caption" aria-disabled={!settled}
            onClick={() => { if (settled) setRead(previous => new Set(previous).add(caption.id)) }}>{content}</button>
        </div>
      })}
      {!unread.length && <p className="seat-waiting">{label.waiting}</p>}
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
        const incoming = newestFirst.filter(c => c.source === pair[1 - i] && c.translation).reverse()
        const latest = newestFirst.find(c => !c.source || c.source === pair[1 - i])
        return <Seat key={pair[i]} language={pair[i]} captions={incoming} phase={phase} onEnd={onEnd}
          error={latest?.error ? latest : undefined} retry={retry} />
      })}
    </div>
  </dialog>
}
