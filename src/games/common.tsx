import { useEffect, useRef, useState } from 'react'
import { ErrorNotice, Icon } from '../components/UI'
import SyncStatus from '../components/SyncStatus'
import { errorMessage } from '../lib/data'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { Mascot, useMascotKind } from '../components/Mascot'
import { playCorrect, playFanfare, playWrong } from '../lib/sound'
import {
  COMPLETION_BONUS_XP,
  buildRound,
  finishGame,
  logAnswer,
  padItems,
  submitAnswer,
} from '../lib/game'
import type { ArcadeItem } from '../lib/game'
import type { QueueItem } from '../lib/queue'
import { XP_PER_GRADE, isCorrect } from '../lib/srs'
import type { Grade, Language, Word } from '../lib/types'

export type GamePhase = 'loading' | 'empty' | 'playing' | 'done'

export function useLangs(): { target: Language; native: Language } {
  const { profile } = useAuth()
  const target = profile?.target_language ?? 'sv'
  const native: Language = target === 'sv' ? 'es' : 'sv'
  return { target, native }
}

export interface GameState {
  error: string | null
  retry: () => void
  phase: GamePhase
  item: QueueItem | null
  index: number
  total: number
  pool: Word[]
  stats: { answered: number; correct: number; xp: number }
  target: Language
  native: Language
  answer: (grade: Grade, opts?: { silent?: boolean }) => void
}

// One hook drives every quiz game. Due and new words come first and carry
// SRS weight; when the daily queue is empty the round pads with not-yet-due
// words (score and XP only), so a game is always playable.
export function useGameRound(
  gameType: string,
  wordFilter?: (word: Word) => boolean,
): GameState {
  const { session, profile } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<GamePhase>('loading')
  const [round, setRound] = useState<{ items: ArcadeItem[]; pool: Word[] }>({
    items: [],
    pool: [],
  })
  const [index, setIndex] = useState(0)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())
  const shownAt = useRef(Date.now())

  useEffect(() => {
    if (!session) return
    setError(null)
    setPhase('loading')
    buildRound(session.user.id, 999)
      .then((r) => {
        const items = padItems(r, wordFilter ?? (() => true), 10)
        setRound({ items, pool: r.pool })
        setPhase(items.length === 0 ? 'empty' : 'playing')
        startedAt.current = Date.now()
        shownAt.current = Date.now()
      })
      .catch((e) => {
        setError(errorMessage(e))
        setPhase('empty')
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id, attempt])

  const target = profile?.target_language ?? 'sv'
  const native: Language = target === 'sv' ? 'es' : 'sv'

  function answer(grade: Grade, opts?: { silent?: boolean }) {
    if (!session || phase !== 'playing') return
    const { item, srsEligible } = round.items[index]
    // Callers that give instant feedback on pick can advance silently here.
    if (!opts?.silent) {
      if (isCorrect(grade)) playCorrect()
      else playWrong()
    }
    if (srsEligible) {
      submitAnswer(
        session.user.id,
        item,
        grade,
        gameType,
        Date.now() - shownAt.current,
      )
    } else {
      logAnswer(
        session.user.id,
        item.word.id,
        isCorrect(grade),
        gameType,
        Date.now() - shownAt.current,
      )
    }
    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (isCorrect(grade) ? 1 : 0),
      xp: stats.xp + XP_PER_GRADE[grade],
    }
    setStats(nextStats)
    if (index + 1 >= round.items.length) {
      const finalXp = nextStats.xp + COMPLETION_BONUS_XP
      setStats({ ...nextStats, xp: finalXp })
      setPhase('done')
      finishGame(
        session.user.id,
        gameType,
        nextStats.correct,
        finalXp,
        startedAt.current,
      )
    } else {
      setIndex(index + 1)
      shownAt.current = Date.now()
    }
  }

  return {
    error,
    retry: () => setAttempt((value) => value + 1),
    phase,
    item: phase === 'playing' ? round.items[index].item : null,
    index,
    total: round.items.length,
    pool: round.pool,
    stats,
    target,
    native,
    answer,
  }
}

export function GameChrome({
  index,
  total,
  children,
}: {
  index: number
  total: number
  children: React.ReactNode
}) {
  return (
    <div className="exercise-stage flex flex-col">
      <div className="round-top">
        <Link to="/" className="round-quit">
          <Icon name="arrow" size={18} />
          Quit
        </Link>
        <span>
          {Math.min(index + 1, total)} / {total}
        </span>
      </div>
      <div
        className="round-progress"
        role="progressbar"
        aria-label="Round progress"
        aria-valuenow={index}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        <div
          style={{ width: (total === 0 ? 0 : (index / total) * 100) + '%' }}
        />
      </div>
      {children}
    </div>
  )
}

export function CenterScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-950 px-6 text-center">
      {children}
    </div>
  )
}

export function EmptyScreen({ message }: { message?: string }) {
  return (
    <CenterScreen>
      <p className="text-lg font-semibold text-slate-200">
        Ready for a new collection?
      </p>
      <p className="mt-2 text-sm text-slate-400">
        {message ?? 'No words available. Activate some packs first.'}
      </p>
      <Link
        to="/"
        className="mt-8 rounded-xl bg-slate-800 px-6 py-3 font-semibold text-slate-200"
      >
        Back home
      </Link>
    </CenterScreen>
  )
}

export function ResultScreen({
  stats,
  summary,
  children,
}: {
  stats: { answered: number; correct: number; xp: number }
  summary?: string
  children?: React.ReactNode
}) {
  const navigate = useNavigate()
  const mascot = useMascotKind()

  useEffect(() => {
    playFanfare()
  }, [])

  return (
    <div className="result-stage">
      <Mascot kind={mascot} pose="cheer" size={120} />
      <h1>Nice work!</h1>
      <p>{summary ?? 'Every round makes your words a little stronger.'}</p>
      <div className="result-stats">
        <div className="result-stat">
          <span>PRACTICE XP</span>
          <strong>+{stats.xp} XP</strong>
        </div>
        <div className="result-stat">
          <span>CORRECT ANSWERS</span>
          <strong>
            {stats.correct} / {stats.answered}
          </strong>
        </div>
      </div>
      <p>Practice completed. Check your save status below.</p>
      <SyncStatus />
      {children}
      <button onClick={() => navigate('/')} className="button primary">
        Done <Icon name="arrow" size={18} />
      </button>
    </div>
  )
}

export function GameErrorScreen({
  message,
  retry,
}: {
  message: string
  retry?: () => void
}) {
  return (
    <CenterScreen>
      <ErrorNotice message={message} retry={retry} />
    </CenterScreen>
  )
}
