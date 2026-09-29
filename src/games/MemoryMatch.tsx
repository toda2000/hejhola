import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { COMPLETION_BONUS_XP, buildRound, finishGame, logAnswer, padItems, shuffleArr, submitAnswer } from '../lib/game'
import type { ArcadeItem } from '../lib/game'
import { playCorrect } from '../lib/sound'
import { speak } from '../lib/tts'
import { GameErrorScreen, CenterScreen, EmptyScreen, GameChrome, ResultScreen, useLangs } from './common'

const PAIRS = 6

interface Card {
  wordId: string
  lang: 'sv' | 'es'
  text: string
}

export default function MemoryMatch() {
  const { session } = useAuth()
  const userId = session?.user.id
  const { target } = useLangs()
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [cards, setCards] = useState<Card[]>([])
  const [flipped, setFlipped] = useState<number[]>([])
  const [matched, setMatched] = useState<Set<string>>(new Set())
  const [moves, setMoves] = useState(0)
  const items = useRef<Map<string, ArcadeItem>>(new Map())
  const startedAt = useRef(Date.now())
  const locked = useRef(false)

  useEffect(() => {
    if (!userId) return
    setError(null); setPhase('loading')
    buildRound(userId, 999)
      .then((round) => {
        const picked = padItems(round, (w) => w.sv.length <= 14 && w.es.length <= 14, PAIRS).slice(0, PAIRS)
        if (picked.length < 3) {
          setPhase('empty')
          return
        }
        items.current = new Map(picked.map((a) => [a.item.word.id, a]))
        setCards(
          shuffleArr(
            picked.flatMap((a) => [
              { wordId: a.item.word.id, lang: 'sv' as const, text: a.item.word.sv },
              { wordId: a.item.word.id, lang: 'es' as const, text: a.item.word.es },
            ]),
          ),
        )
        startedAt.current = Date.now()
        setPhase('playing')
      })
      .catch(() => { setError('Your words could not be loaded. Please reconnect.'); setPhase('empty') })
  }, [userId, attempt])

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (error) return <GameErrorScreen message={error} retry={() => setAttempt(v => v + 1)} />
  if (phase === 'empty') return <EmptyScreen message="Not enough words available. Activate more packs first." />

  const pairCount = items.current.size
  const xp = pairCount * 2 + COMPLETION_BONUS_XP

  if (phase === 'done') {
    return (
      <ResultScreen
        stats={{ answered: moves, correct: pairCount, xp }}
        summary={`${pairCount} pairs in ${moves} moves`}
      />
    )
  }

  function tap(index: number) {
    if (!session || locked.current) return
    const card = cards[index]
    if (matched.has(card.wordId) || flipped.includes(index)) return

    if (flipped.length === 0) {
      setFlipped([index])
      return
    }

    const firstIndex = flipped[0]
    const first = cards[firstIndex]
    setFlipped([firstIndex, index])
    setMoves((m) => m + 1)

    if (first.wordId === card.wordId && first.lang !== card.lang) {
      playCorrect()
      const arcade = items.current.get(card.wordId)
      // Hear the matched word in the language you're learning.
      if (arcade) speak(arcade.item.word[target], target)
      if (arcade?.srsEligible) {
        submitAnswer(session.user.id, arcade.item, 'good', 'memory', 0)
      } else {
        logAnswer(session.user.id, card.wordId, true, 'memory', 0)
      }
      const nextMatched = new Set(matched).add(card.wordId)
      setMatched(nextMatched)
      setFlipped([])
      if (nextMatched.size === pairCount) {
        finishGame(session.user.id, 'memory', pairCount, xp, startedAt.current)
        setTimeout(() => setPhase('done'), 600)
      }
    } else {
      locked.current = true
      setTimeout(() => {
        locked.current = false
        setFlipped([])
      }, 900)
    }
  }

  return (
    <GameChrome index={matched.size} total={pairCount}>
      <p className="mt-4 text-center text-sm text-slate-500">Match each Swedish word with its Spanish twin.</p>
      <div className="mt-4 grid flex-1 grid-cols-3 content-center gap-2">
        {cards.map((card, i) => {
          const isUp = matched.has(card.wordId) || flipped.includes(i)
          const isMatched = matched.has(card.wordId)
          return (
            <button
              key={`${card.wordId}-${card.lang}`}
              onClick={() => tap(i)}
              className={`flex min-h-20 items-center justify-center rounded-xl border p-2 text-center text-sm font-semibold transition active:scale-95 ${
                isMatched
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : isUp
                    ? 'border-amber-400/60 bg-amber-400/10 text-slate-100'
                    : 'border-slate-700 bg-slate-900 text-transparent'
              }`}
            >
              {isUp ? card.text : '?'}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">{moves} moves</p>
    </GameChrome>
  )
}
