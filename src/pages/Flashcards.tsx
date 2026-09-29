import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { GameErrorScreen, ResultScreen } from '../games/common'
import { COMPLETION_BONUS_XP, finishGame, submitAnswer } from '../lib/game'
import { buildQueue } from '../lib/queue'
import { supabase } from '../lib/supabase'
import type { QueueItem } from '../lib/queue'
import { playCorrect, playWrong } from '../lib/sound'
import { XP_PER_GRADE, isCorrect } from '../lib/srs'
import { speak } from '../lib/tts'
import type { Grade } from '../lib/types'

type Phase = 'loading' | 'empty' | 'playing' | 'done'

const GRADE_BUTTONS: { grade: Grade; label: string; className: string }[] = [
  { grade: 'again', label: 'Again', className: 'bg-rose-100 text-rose-800 border-rose-200' },
  { grade: 'hard', label: 'Hard', className: 'bg-orange-100 text-orange-800 border-orange-200' },
  { grade: 'good', label: 'Good', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { grade: 'easy', label: 'Easy', className: 'bg-sky-100 text-sky-800 border-sky-200' },
]

export default function Flashcards() {
  const { session, profile } = useAuth()
  const userId = session?.user.id
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<Phase>('loading')
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const [nextDue, setNextDue] = useState<string | null>(null)
  const startedAt = useRef(Date.now())
  const cardShownAt = useRef(Date.now())
  const finished = useRef(false)

  useEffect(() => {
    if (!userId) return
    setError(null); setPhase('loading')
    buildQueue(userId)
      .then(async (q) => {
        setQueue(q.items)
        if (q.items.length === 0) {
          const { data } = await supabase
            .from('srs_state')
            .select('due_at')
            .eq('user_id', userId)
            .order('due_at')
            .limit(1)
          setNextDue(data?.[0]?.due_at ?? null)
          setPhase('empty')
        } else {
          setPhase('playing')
        }
        startedAt.current = Date.now()
        cardShownAt.current = Date.now()
      })
      .catch(() => { setError('Your cards could not be loaded. Please check your connection.'); setPhase('empty') })
  }, [userId, attempt])

  // Speak the target word as it comes into view: recognition cards show it on
  // the front, so speak on show; production cards hide it until the answer is
  // revealed, so wait for the flip.
  useEffect(() => {
    if (phase !== 'playing') return
    const card = queue[index]
    const tgt = profile?.target_language
    if (!card || !tgt) return
    const producing = (card.srs?.reps ?? 0) >= 2
    if (producing ? revealed : !revealed) speak(card.word[tgt], tgt)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, revealed, phase])

  if (!session || !profile?.target_language) return null
  const target = profile.target_language
  const native = target === 'sv' ? 'es' : 'sv'

  async function grade(g: Grade) {
    if (!session) return
    if (isCorrect(g)) playCorrect()
    else playWrong()
    const item = queue[index]
    const next = submitAnswer(session.user.id, item, g, 'flashcards', Date.now() - cardShownAt.current)

    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (isCorrect(g) ? 1 : 0),
      xp: stats.xp + XP_PER_GRADE[g],
    }
    setStats(nextStats)

    // Failed cards come back at the end of this session.
    const nextQueue =
      g === 'again'
        ? [
            ...queue,
            {
              word: item.word,
              srs: {
                ...next,
                due_at: next.due_at.toISOString(),
                user_id: session.user.id,
                word_id: item.word.id,
              },
            },
          ]
        : queue

    if (index + 1 >= nextQueue.length) {
      const finalStats = { ...nextStats, xp: nextStats.xp + COMPLETION_BONUS_XP }
      setStats(finalStats)
      setPhase('done')
      if (!finished.current) {
        finished.current = true
        finishGame(session.user.id, 'flashcards', finalStats.correct, finalStats.xp, startedAt.current)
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

  if (error) return <GameErrorScreen message={error} retry={() => setAttempt(v => v + 1)} />
  if (phase === 'empty') {
    return (
      <Screen>
        <p className="text-lg font-semibold text-slate-200">All caught up</p>
        <p className="mt-2 max-w-xs text-sm text-slate-400">
          {nextDue
            ? `Your schedule is clear and today's new words are done. Next review ${formatUntil(nextDue)}.`
            : 'No cards yet. Activate some packs to start learning.'}
        </p>
        <p className="mt-2 max-w-xs text-sm text-slate-500">
          The other games are always open for extra practice.
        </p>
        <Link to="/" className="mt-8 rounded-xl bg-slate-800 px-6 py-3 font-semibold text-slate-200">Back home</Link>
      </Screen>
    )
  }

  if (phase === 'done') {
    return <ResultScreen stats={stats} />
  }

  const item = queue[index]
  // New cards show the target language first (recognition); once a card has
  // been seen a couple of times the direction flips to production.
  const produce = (item.srs?.reps ?? 0) >= 2
  const front = produce ? item.word[native] : item.word[target]
  const back = produce ? item.word[target] : item.word[native]

  return (
    <div className="exercise-stage flex flex-col">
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

      <div
        role="button" tabIndex={0} aria-label="Reveal the translation" onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setRevealed(true) } }}
        onClick={() => setRevealed(true)}
        className="mt-6 flex flex-1 cursor-pointer flex-col items-center justify-center rounded-3xl border border-slate-800 bg-slate-900 px-6 text-center"
      >
        <p className="text-3xl font-bold text-slate-100">{front}</p>
        {revealed ? (
          <>
            <p className="mt-6 text-2xl font-semibold text-amber-300">{back}</p>
            <button
              onClick={(e) => {
                e.stopPropagation()
                speak(item.word[target], target, 0.9, true)
              }}
              className="mt-5 flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-slate-800 transition active:scale-90"
              aria-label="Hear the word"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-slate-300">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
              </svg>
            </button>
          </>
        ) : (
          <p className="mt-6 text-sm text-slate-500">Tap to reveal</p>
        )}
      </div>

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

function formatUntil(dueAt: string): string {
  const ms = new Date(dueAt).getTime() - Date.now()
  if (ms <= 0) return 'any moment (refresh!)'
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return `in about ${Math.max(1, minutes)} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `in about ${hours} ${hours === 1 ? 'hour' : 'hours'}`
  const days = Math.round(hours / 24)
  return days === 1 ? 'tomorrow' : `in ${days} days`
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-950 px-6 text-center">
      {children}
    </div>
  )
}
