import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { COMPLETION_BONUS_XP, buildRound, finishGame, logAnswer, padItems, submitAnswer } from '../lib/game'
import type { ArcadeItem } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { stripDiacritics } from '../lib/text'
import { XP_PER_GRADE, isCorrect } from '../lib/srs'
import { speak } from '../lib/tts'
import type { Grade } from '../lib/types'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useLangs } from './common'

const ROUND = 5
const MAX_WRONG = 6

const KEYBOARDS: Record<'sv' | 'es', string[]> = {
  sv: ['abcdefghij', 'klmnopqrst', 'uvwxyzåäö'],
  es: ['abcdefghij', 'klmnopqrst', 'uvwxyzñ'],
}

export default function Hangman() {
  const { session } = useAuth()
  const { target, native } = useLangs()
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [items, setItems] = useState<ArcadeItem[]>([])
  const [index, setIndex] = useState(0)
  const [guessed, setGuessed] = useState<Set<string>>(new Set())
  const [wrong, setWrong] = useState(0)
  const [outcome, setOutcome] = useState<'won' | 'lost' | null>(null)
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

  // Swedish treats å/ä/ö as their own letters; Spanish reveals é via e but
  // keeps ñ distinct (it has its own key).
  function matches(letter: string, char: string): boolean {
    if (letter === char) return true
    if (target === 'es' && letter !== 'n') return stripDiacritics(char) === letter
    return false
  }

  const revealedWord = word
    .split('')
    .map((ch) => ([...guessed].some((g) => matches(g, ch)) ? ch : '_'))

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (phase === 'empty') return <EmptyScreen message="No single words available. Activate more packs." />
  if (phase === 'done') return <ResultScreen stats={stats} />
  if (!current) return null

  function advance(grade: Grade) {
    if (!session) return
    if (current.srsEligible) {
      submitAnswer(session.user.id, current.item, grade, 'hangman', Date.now() - shownAt.current)
    } else {
      logAnswer(session.user.id, current.item.word.id, isCorrect(grade), 'hangman', Date.now() - shownAt.current)
    }
    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (isCorrect(grade) ? 1 : 0),
      xp: stats.xp + XP_PER_GRADE[grade],
    }
    if (index + 1 >= items.length) {
      const finalStats = { ...nextStats, xp: nextStats.xp + COMPLETION_BONUS_XP }
      setStats(finalStats)
      finishGame(session.user.id, 'hangman', finalStats.correct, finalStats.xp, startedAt.current)
      setPhase('done')
    } else {
      setStats(nextStats)
      setIndex(index + 1)
      setGuessed(new Set())
      setWrong(0)
      setOutcome(null)
      shownAt.current = Date.now()
    }
  }

  function guess(letter: string) {
    if (outcome !== null || guessed.has(letter)) return
    const nextGuessed = new Set(guessed).add(letter)
    setGuessed(nextGuessed)

    const hit = word.split('').some((ch) => matches(letter, ch))
    if (!hit) {
      const nextWrong = wrong + 1
      setWrong(nextWrong)
      if (nextWrong >= MAX_WRONG) {
        playWrong()
        speak(current.item.word[target], target)
        setOutcome('lost')
        setTimeout(() => advance('again'), 1600)
      }
      return
    }
    const allRevealed = word
      .split('')
      .every((ch) => [...nextGuessed].some((g) => matches(g, ch)))
    if (allRevealed) {
      playCorrect()
      speak(current.item.word[target], target)
      setOutcome('won')
      setTimeout(() => advance(wrong <= 2 ? 'good' : 'hard'), 900)
    }
  }

  return (
    <GameChrome index={index} total={items.length}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">
          Hint: <span className="font-semibold text-slate-300">{current.item.word[native]}</span>
        </p>

        <div className="mt-2 flex gap-1.5">
          {Array.from({ length: MAX_WRONG }, (_, i) => (
            <div
              key={i}
              className={`h-2.5 w-2.5 rounded-full ${i < MAX_WRONG - wrong ? 'bg-emerald-400' : 'bg-slate-700'}`}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-1.5">
          {outcome === 'lost' ? (
            <p className="text-2xl font-bold tracking-widest text-rose-400">{word}</p>
          ) : (
            revealedWord.map((ch, i) => (
              <div
                key={i}
                className={`flex h-11 w-8 items-center justify-center border-b-2 text-xl font-bold ${
                  ch === '_' ? 'border-slate-600 text-transparent' : 'border-emerald-500/60 text-slate-100'
                }`}
              >
                {ch === '_' ? '.' : ch}
              </div>
            ))
          )}
        </div>
        {outcome === 'won' && <p className="mt-4 font-semibold text-emerald-400">Got it!</p>}
      </div>

      <div className="space-y-1.5">
        {KEYBOARDS[target].map((row) => (
          <div key={row} className="flex justify-center gap-1.5">
            {row.split('').map((letter) => {
              const used = guessed.has(letter)
              const wasHit = used && word.split('').some((ch) => matches(letter, ch))
              return (
                <button
                  key={letter}
                  onClick={() => guess(letter)}
                  disabled={used || outcome !== null}
                  className={`h-11 min-w-8 flex-1 rounded-lg border text-sm font-bold transition active:scale-90 ${
                    used
                      ? wasHit
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                        : 'border-slate-800 bg-slate-900/50 text-slate-700'
                      : 'border-slate-700 bg-slate-900 text-slate-200'
                  }`}
                >
                  {letter}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </GameChrome>
  )
}
