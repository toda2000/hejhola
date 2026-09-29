import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { buildRound, finishGame, logAnswer, padItems, pickDistractors, shuffleArr, submitAnswer } from '../lib/game'
import type { ArcadeItem } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import type { Word } from '../lib/types'
import { GameErrorScreen, CenterScreen, EmptyScreen, ResultScreen, useLangs } from './common'
import { Link } from 'react-router-dom'

const SECONDS = 60

export default function Blitz() {
  const { session } = useAuth()
  const userId = session?.user.id
  const { target, native } = useLangs()
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [items, setItems] = useState<ArcadeItem[]>([])
  const [pool, setPool] = useState<Word[]>([])
  const [index, setIndex] = useState(0)
  const [timeLeft, setTimeLeft] = useState(SECONDS)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())
  const finished = useRef(false)

  useEffect(() => {
    if (!userId) return
    setError(null); setPhase('loading')
    buildRound(userId, 999)
      .then((round) => {
        // Big pile: due/new words carry SRS weight, the rest of the pool
        // pads the round so 60 seconds never runs out of questions.
        const picked = padItems(round, () => true, 200)
        if (picked.length < 4) {
          setPhase('empty')
          return
        }
        setItems(picked)
        setPool(round.pool)
        startedAt.current = Date.now()
        setPhase('playing')
      })
      .catch(() => { setError('Your words could not be loaded. Please reconnect.'); setPhase('empty') })
  }, [userId, attempt])

  useEffect(() => {
    if (phase !== 'playing') return
    const t = setInterval(() => setTimeLeft((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [phase])

  useEffect(() => {
    if (phase === 'playing' && timeLeft <= 0 && session && !finished.current) {
      finished.current = true
      const xp = stats.xp + 5
      setStats((s) => ({ ...s, xp }))
      finishGame(session.user.id, 'blitz', score, xp, startedAt.current)
      setPhase('done')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase])

  const current = items[index % Math.max(1, items.length)]
  const produce = index % 2 === 1
  const options = useMemo(() => {
    if (!current) return []
    return shuffleArr([current.item.word, ...pickDistractors(pool, current.item.word, 3)])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (error) return <GameErrorScreen message={error} retry={() => setAttempt(v => v + 1)} />
  if (phase === 'empty') return <EmptyScreen message="Not enough words for a blitz. Activate more packs." />
  if (phase === 'done') return <ResultScreen stats={{ answered: stats.answered, correct: stats.correct, xp: stats.xp }} />
  if (!current) return null

  const promptLang = produce ? native : target
  const answerLang = produce ? target : native

  function choose(wordId: string) {
    if (!session || picked !== null || timeLeft <= 0) return
    const correct = wordId === current.item.word.id
    if (correct) playCorrect()
    else playWrong()
    setPicked(wordId)
    if (current.srsEligible) {
      submitAnswer(session.user.id, current.item, correct ? 'good' : 'again', 'blitz', 0)
    } else {
      logAnswer(session.user.id, current.item.word.id, correct, 'blitz', 0)
    }
    if (correct) {
      setScore((s) => s + 10 + combo * 2)
      setCombo((c) => c + 1)
    } else {
      setCombo(0)
    }
    setStats((s) => ({
      answered: s.answered + 1,
      correct: s.correct + (correct ? 1 : 0),
      xp: s.xp + (correct ? 1 : 0),
    }))
    setTimeout(() => {
      setPicked(null)
      setIndex((i) => i + 1)
    }, correct ? 250 : 700)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 px-6 pb-8 pt-6">
      <div className="flex items-center justify-between text-sm">
        <Link to="/" className="rounded-lg px-2 py-1 text-slate-400 hover:text-slate-200">Quit</Link>
        <span className={`text-lg font-bold ${timeLeft <= 10 ? 'text-rose-400' : 'text-slate-200'}`}>{timeLeft}s</span>
        <span className="font-semibold text-amber-400">{score}</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-amber-400 transition-all duration-1000 ease-linear"
          style={{ width: `${(timeLeft / SECONDS) * 100}%` }}
        />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        {combo >= 3 && <p className="text-sm font-bold text-orange-400">{combo} combo!</p>}
        <p className="mt-2 text-center text-3xl font-bold text-slate-100">{current.item.word[promptLang]}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          let style = 'border-slate-700 bg-slate-900 text-slate-200'
          if (picked !== null) {
            if (option.id === current.item.word.id) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
            else if (option.id === picked) style = 'border-rose-500 bg-rose-500/15 text-rose-300'
          }
          return (
            <button
              key={option.id}
              onClick={() => choose(option.id)}
              className={`rounded-xl border px-3 py-4 font-semibold transition active:scale-[0.98] ${style}`}
            >
              {option[answerLang]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
