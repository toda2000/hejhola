import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { buildQueue } from '../lib/queue'
import type { QueueItem } from '../lib/queue'
import { NEW_CARD, XP_PER_GRADE, isCorrect, review } from '../lib/srs'
import type { Grade } from '../lib/types'

type Phase = 'loading' | 'empty' | 'playing' | 'done'

const GRADE_BUTTONS: { grade: Grade; label: string; className: string }[] = [
  { grade: 'again', label: 'Again', className: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
  { grade: 'hard', label: 'Hard', className: 'bg-orange-500/15 text-orange-300 border-orange-500/40' },
  { grade: 'good', label: 'Good', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  { grade: 'easy', label: 'Easy', className: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
]

export default function Flashcards() {
  const { session, profile } = useAuth()
  const navigate = useNavigate()
  const [phase, setPhase] = useState<Phase>('loading')
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())
  const cardShownAt = useRef(Date.now())
  const finished = useRef(false)

  useEffect(() => {
    if (!session) return
    buildQueue(session.user.id)
      .then((q) => {
        setQueue(q.items)
        setPhase(q.items.length === 0 ? 'empty' : 'playing')
        startedAt.current = Date.now()
        cardShownAt.current = Date.now()
      })
      .catch(() => setPhase('empty'))
  }, [session])

  if (!session || !profile?.target_language) return null
  const target = profile.target_language
  const native = target === 'sv' ? 'es' : 'sv'

  async function grade(g: Grade) {
    if (!session) return
    const item = queue[index]
    const current = item.srs ?? { ...NEW_CARD }
    const next = review(current, g)
    const responseMs = Date.now() - cardShownAt.current

    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (isCorrect(g) ? 1 : 0),
      xp: stats.xp + XP_PER_GRADE[g],
    }
    setStats(nextStats)

    // Fire and continue; a lost write costs one review, not the session.
    void supabase.from('srs_state').upsert({
      user_id: session.user.id,
      word_id: item.word.id,
      ease: next.ease,
      interval_days: next.interval_days,
      reps: next.reps,
      lapses: next.lapses,
      due_at: next.due_at.toISOString(),
      updated_at: new Date().toISOString(),
    })
    void supabase.from('review_log').insert({
      user_id: session.user.id,
      word_id: item.word.id,
      game_type: 'flashcards',
      grade: g,
      correct: isCorrect(g),
      response_ms: responseMs,
    })

    // Failed cards come back at the end of this session.
    const nextQueue = g === 'again' ? [...queue, { word: item.word, srs: { ...item.srs, ...next, due_at: next.due_at.toISOString(), user_id: session.user.id, word_id: item.word.id } }] : queue

    if (index + 1 >= nextQueue.length) {
      setPhase('done')
      if (!finished.current) {
        finished.current = true
        void supabase.from('game_sessions').insert({
          user_id: session.user.id,
          game_type: 'flashcards',
          score: nextStats.correct,
          xp: nextStats.xp,
          duration_s: Math.round((Date.now() - startedAt.current) / 1000),
        })
      }
    } else {
      setQueue(nextQueue)
      setIndex(index + 1)
      setRevealed(false)
      cardShownAt.current = Date.now()
    }
  }

  if (phase === 'loading') {
    return <Screen><p className="text-slate-400">Loading cards...</p></Screen>
  }

  if (phase === 'empty') {
    return (
      <Screen>
        <p className="text-lg font-semibold text-slate-200">All caught up</p>
        <p className="mt-2 text-sm text-slate-400">No cards due right now. Come back later or activate more packs.</p>
        <Link to="/" className="mt-8 rounded-xl bg-slate-800 px-6 py-3 font-semibold text-slate-200">Back home</Link>
      </Screen>
    )
  }

  if (phase === 'done') {
    return (
      <Screen>
        <p className="text-3xl font-extrabold text-amber-400">+{stats.xp} XP</p>
        <p className="mt-3 text-lg font-semibold text-slate-200">
          {stats.correct} of {stats.answered} correct
        </p>
        <button
          onClick={() => navigate('/')}
          className="mt-8 rounded-xl bg-amber-400 px-8 py-3 font-semibold text-slate-950 transition active:scale-95"
        >
          Done
        </button>
      </Screen>
    )
  }

  const item = queue[index]
  // New cards show the target language first (recognition); once a card has
  // been seen a couple of times the direction flips to production.
  const produce = (item.srs?.reps ?? 0) >= 2
  const front = produce ? item.word[native] : item.word[target]
  const back = produce ? item.word[target] : item.word[native]

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 px-6 pb-8 pt-6">
      <div className="flex items-center justify-between text-sm text-slate-400">
        <Link to="/" className="rounded-lg px-2 py-1 hover:text-slate-200">Quit</Link>
        <span>
          {index + 1} / {queue.length}
        </span>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-amber-400 transition-all"
          style={{ width: `${(index / queue.length) * 100}%` }}
        />
      </div>

      <button
        onClick={() => setRevealed(true)}
        className="mt-6 flex flex-1 flex-col items-center justify-center rounded-3xl border border-slate-800 bg-slate-900 px-6 text-center"
      >
        <p className="text-3xl font-bold text-slate-100">{front}</p>
        {revealed ? (
          <p className="mt-6 text-2xl font-semibold text-amber-300">{back}</p>
        ) : (
          <p className="mt-6 text-sm text-slate-500">Tap to reveal</p>
        )}
      </button>

      <div className="mt-6 grid grid-cols-4 gap-2">
        {revealed ? (
          GRADE_BUTTONS.map(({ grade: g, label, className }) => (
            <button
              key={g}
              onClick={() => grade(g)}
              className={`rounded-xl border py-4 text-sm font-semibold transition active:scale-95 ${className}`}
            >
              {label}
            </button>
          ))
        ) : (
          <button
            onClick={() => setRevealed(true)}
            className="col-span-4 rounded-xl bg-slate-800 py-4 font-semibold text-slate-200 transition active:scale-95"
          >
            Show answer
          </button>
        )}
      </div>
    </div>
  )
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-950 px-6 text-center">
      {children}
    </div>
  )
}
