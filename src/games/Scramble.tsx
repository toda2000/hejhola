import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { COMPLETION_BONUS_XP, buildRound, finishGame, logAnswer, padItems, shuffleArr, submitAnswer } from '../lib/game'
import type { ArcadeItem } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { XP_PER_GRADE, isCorrect } from '../lib/srs'
import { speak } from '../lib/tts'
import type { Grade } from '../lib/types'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useLangs } from './common'

const ROUND = 8

function scrambleWord(word: string): string[] {
  const letters = word.toLowerCase().split('')
  if (new Set(letters).size < 2) return letters
  let out = letters
  for (let tries = 0; tries < 10; tries++) {
    out = shuffleArr(letters)
    if (out.join('') !== letters.join('')) break
  }
  return out
}

export default function Scramble() {
  const { session } = useAuth()
  const { target, native } = useLangs()
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [items, setItems] = useState<ArcadeItem[]>([])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number[]>([])
  const [wrongAttempt, setWrongAttempt] = useState(false)
  const [failedOnce, setFailedOnce] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())
  const shownAt = useRef(Date.now())

  useEffect(() => {
    if (!session) return
    buildRound(session.user.id, 999)
      .then((round) => {
        const filter = (w: { sv: string; es: string }) => {
          const t = target === 'sv' ? w.sv : w.es
          return !t.includes(' ') && t.length >= 3 && t.length <= 12
        }
        const picked = padItems(round, filter, ROUND)
        setItems(picked)
        setPhase(picked.length === 0 ? 'empty' : 'playing')
        startedAt.current = Date.now()
        shownAt.current = Date.now()
      })
      .catch(() => setPhase('empty'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id])

  const current = items[index]
  const word = current ? current.item.word[target].toLowerCase() : ''
  const letters = useMemo(() => scrambleWord(word), [word])

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (phase === 'empty') return <EmptyScreen message="No single words available to scramble. Activate more packs." />
  if (phase === 'done') return <ResultScreen stats={stats} />
  if (!current) return null

  const attempt = picked.map((i) => letters[i]).join('')

  function advance(grade: Grade) {
    if (!session) return
    if (current.srsEligible) {
      submitAnswer(session.user.id, current.item, grade, 'scramble', Date.now() - shownAt.current)
    } else {
      logAnswer(session.user.id, current.item.word.id, isCorrect(grade), 'scramble', Date.now() - shownAt.current)
    }
    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (isCorrect(grade) ? 1 : 0),
      xp: stats.xp + XP_PER_GRADE[grade],
    }
    if (index + 1 >= items.length) {
      const finalStats = { ...nextStats, xp: nextStats.xp + COMPLETION_BONUS_XP }
      setStats(finalStats)
      finishGame(session.user.id, 'scramble', finalStats.correct, finalStats.xp, startedAt.current)
      setPhase('done')
    } else {
      setStats(nextStats)
      setIndex(index + 1)
      setPicked([])
      setFailedOnce(false)
      setRevealed(false)
      shownAt.current = Date.now()
    }
  }

  function tapLetter(i: number) {
    if (picked.includes(i) || revealed) return
    const next = [...picked, i]
    setPicked(next)
    if (next.length === letters.length) {
      const guess = next.map((x) => letters[x]).join('')
      if (guess === word) {
        playCorrect()
        speak(current.item.word[target], target)
        setTimeout(() => advance(failedOnce ? 'hard' : 'good'), 500)
      } else {
        playWrong()
        setWrongAttempt(true)
        setFailedOnce(true)
        setTimeout(() => {
          setWrongAttempt(false)
          setPicked([])
        }, 700)
      }
    }
  }

  function reveal() {
    playWrong()
    speak(current.item.word[target], target)
    setRevealed(true)
    setTimeout(() => advance('again'), 1400)
  }

  return (
    <GameChrome index={index} total={items.length}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">Unscramble</p>
        <p className="mt-2 text-lg font-semibold text-slate-300">{current.item.word[native]}</p>

        <div className={`mt-8 flex min-h-12 flex-wrap justify-center gap-1.5 ${wrongAttempt ? 'animate-pulse' : ''}`}>
          {revealed ? (
            <p className="text-2xl font-bold text-emerald-400">{word}</p>
          ) : (
            letters.map((_, slot) => (
              <div
                key={slot}
                className={`flex h-11 w-9 items-center justify-center rounded-lg border text-lg font-bold ${
                  wrongAttempt
                    ? 'border-rose-500 text-rose-300'
                    : 'border-slate-700 bg-slate-900 text-slate-100'
                }`}
              >
                {attempt[slot] ?? ''}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {letters.map((letter, i) => (
          <button
            key={i}
            onClick={() => tapLetter(i)}
            disabled={picked.includes(i) || revealed}
            className="h-12 w-11 rounded-xl border border-slate-700 bg-slate-900 text-lg font-bold text-slate-100 transition active:scale-90 disabled:opacity-25"
          >
            {letter}
          </button>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-4">
        <button
          onClick={() => setPicked(picked.slice(0, -1))}
          disabled={picked.length === 0 || revealed}
          className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-300 disabled:opacity-40"
        >
          Undo
        </button>
        <button
          onClick={reveal}
          disabled={revealed}
          className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-400 disabled:opacity-40"
        >
          Give up
        </button>
      </div>
    </GameChrome>
  )
}
