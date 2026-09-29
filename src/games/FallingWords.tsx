import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { COMPLETION_BONUS_XP, buildRound, finishGame, logAnswer, padItems, pickDistractors, shuffleArr, submitAnswer } from '../lib/game'
import type { ArcadeItem } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { XP_PER_GRADE, isCorrect } from '../lib/srs'
import { speak } from '../lib/tts'
import type { Grade, Word } from '../lib/types'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useLangs } from './common'

const ROUND = 12
const START_MS = 7000
const STEP_MS = 300
const MIN_MS = 3500

export default function FallingWords() {
  const { session } = useAuth()
  const { target, native } = useLangs()
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [items, setItems] = useState<ArcadeItem[]>([])
  const [pool, setPool] = useState<Word[]>([])
  const [index, setIndex] = useState(0)
  const [falling, setFalling] = useState(false)
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const [duration, setDuration] = useState(START_MS)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())
  const missTimer = useRef<number | null>(null)

  useEffect(() => {
    if (!session) return
    buildRound(session.user.id, 999)
      .then((round) => {
        const picked = padItems(round, (w) => w[target].length <= 16, ROUND)
        if (picked.length < 4) {
          setPhase('empty')
          return
        }
        setItems(picked)
        setPool(round.pool)
        startedAt.current = Date.now()
        setPhase('playing')
      })
      .catch(() => setPhase('empty'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id])

  const current = items[index]
  const options = useMemo(() => {
    if (!current) return []
    return shuffleArr([current.item.word, ...pickDistractors(pool, current.item.word, 2)])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  // Start the fall on each new word: flip the CSS transition on the next
  // frame, and arm the miss timer.
  useEffect(() => {
    if (phase !== 'playing' || !current || feedback !== null) return
    setFalling(false)
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setFalling(true)))
    missTimer.current = window.setTimeout(() => resolve('again'), duration)
    return () => {
      cancelAnimationFrame(raf)
      if (missTimer.current) clearTimeout(missTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index])

  // Speak each falling word so you hear it as it appears.
  useEffect(() => {
    if (phase === 'playing' && current) speak(current.item.word[target], target)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index])

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (phase === 'empty') return <EmptyScreen message="Not enough words. Activate more packs." />
  if (phase === 'done') return <ResultScreen stats={stats} />
  if (!current) return null

  function resolve(grade: Grade) {
    if (!session || feedback !== null) return
    if (missTimer.current) clearTimeout(missTimer.current)
    if (isCorrect(grade)) playCorrect()
    else playWrong()
    setFeedback(isCorrect(grade) ? 'correct' : 'wrong')
    if (current.srsEligible) {
      submitAnswer(session.user.id, current.item, grade, 'falling', 0)
    } else {
      logAnswer(session.user.id, current.item.word.id, isCorrect(grade), 'falling', 0)
    }
    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (isCorrect(grade) ? 1 : 0),
      xp: stats.xp + XP_PER_GRADE[grade],
    }
    if (isCorrect(grade)) setDuration((d) => Math.max(MIN_MS, d - STEP_MS))

    setTimeout(() => {
      setFeedback(null)
      if (index + 1 >= items.length) {
        const finalStats = { ...nextStats, xp: nextStats.xp + COMPLETION_BONUS_XP }
        setStats(finalStats)
        finishGame(session.user.id, 'falling', finalStats.correct, finalStats.xp, startedAt.current)
        setPhase('done')
      } else {
        setStats(nextStats)
        setIndex(index + 1)
      }
    }, isCorrect(grade) ? 350 : 1100)
  }

  function choose(wordId: string) {
    resolve(wordId === current.item.word.id ? 'good' : 'again')
  }

  return (
    <GameChrome index={index} total={items.length}>
      <div className="relative flex-1 overflow-hidden">
        <p
          className="absolute left-0 right-0 text-center text-2xl font-bold text-slate-100"
          style={{
            top: falling && feedback === null ? '85%' : '2%',
            transition: falling && feedback === null ? `top ${duration}ms linear` : 'none',
          }}
        >
          {feedback === 'wrong' ? (
            <span className="text-rose-400">
              {current.item.word[target]} = <span className="text-emerald-300">{current.item.word[native]}</span>
            </span>
          ) : (
            current.item.word[target]
          )}
        </p>
      </div>

      <div className="grid gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            onClick={() => choose(option.id)}
            disabled={feedback !== null}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3.5 font-semibold text-slate-200 transition active:scale-[0.98] disabled:opacity-60"
          >
            {option[native]}
          </button>
        ))}
      </div>
    </GameChrome>
  )
}
