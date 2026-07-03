import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { SENTENCES } from '../content/sentences'
import type { SentenceItem } from '../content/sentences'
import { COMPLETION_BONUS_XP, finishGame, shuffleArr } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useLangs } from './common'

const ROUND = 6
const START_FALL_MS = 13000
const STEP_FALL_MS = 1000
const MIN_FALL_MS = 7000
const STAGGER_MS = 900

type Feedback = 'correct' | 'floor' | null

// Sentence builder's arcade sibling: the same chunks rain from the top
// and must be tapped in sentence order before any of them lands. No SRS
// writes (sentence content, not word pairs); XP via finishGame only.
export default function WordRain() {
  const { session } = useAuth()
  const { target } = useLangs()
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [items, setItems] = useState<SentenceItem[]>([])
  const [index, setIndex] = useState(0)
  const [displayOrder, setDisplayOrder] = useState<number[]>([])
  const [placed, setPlaced] = useState<string[]>([])
  const [falling, setFalling] = useState(false)
  const [wrongFlash, setWrongFlash] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [fallMs, setFallMs] = useState(START_FALL_MS)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())
  const landTimers = useRef<Map<number, number>>(new Map())
  const advancing = useRef(false)

  useEffect(() => {
    const pool = SENTENCES.filter((s) => s.lang === target)
    const round = shuffleArr(pool).slice(0, ROUND)
    setItems(round)
    setPhase(round.length === 0 ? 'empty' : 'playing')
    startedAt.current = Date.now()
  }, [target])

  const item = items[index]

  // New sentence: shuffle which chunk falls in which lane/slot, start the
  // rain, and arm one landing timer per chunk. A chunk whose timer fires
  // while still unplaced has hit the floor.
  useEffect(() => {
    if (phase !== 'playing' || !item) return
    advancing.current = false
    const order = shuffleArr(item.chunks.map((_, i) => i))
    setDisplayOrder(order)
    setPlaced([])
    setFeedback(null)
    setWrongFlash(null)
    setFalling(false)
    requestAnimationFrame(() => requestAnimationFrame(() => setFalling(true)))
    const timers = new Map<number, number>()
    order.forEach((chunkIdx, pos) => {
      timers.set(
        chunkIdx,
        window.setTimeout(() => resolveFloor(), pos * STAGGER_MS + fallMs),
      )
    })
    landTimers.current = timers
    return () => {
      for (const t of timers.values()) clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index, item?.id])

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (phase === 'empty') return <EmptyScreen message="No sentences for your language yet." />
  if (phase === 'done') return <ResultScreen stats={stats} />
  if (!item) return null

  const correctSentence = item.chunks.join(' ')
  // Accepted orderings as chunk-text sequences; a tap is right if it
  // extends any of them.
  const candidates = [item.chunks, ...(item.alsoCorrect ?? [])]

  function advance(correct: boolean) {
    if (!session || advancing.current) return
    advancing.current = true
    for (const t of landTimers.current.values()) clearTimeout(t)
    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (correct ? 1 : 0),
      xp: stats.xp + (correct ? 2 : 0),
    }
    if (correct) setFallMs((d) => Math.max(MIN_FALL_MS, d - STEP_FALL_MS))
    setTimeout(() => {
      if (index + 1 >= items.length) {
        const finalStats = { ...nextStats, xp: nextStats.xp + COMPLETION_BONUS_XP }
        setStats(finalStats)
        finishGame(session.user.id, 'rain', finalStats.correct, finalStats.xp, startedAt.current)
        setPhase('done')
      } else {
        setStats(nextStats)
        setIndex(index + 1)
      }
    }, correct ? 800 : 2400)
  }

  function resolveFloor() {
    if (advancing.current) return
    playWrong()
    setFeedback('floor')
    advance(false)
  }

  function tap(chunkIdx: number) {
    if (feedback !== null || advancing.current) return
    const text = item.chunks[chunkIdx]
    const fits = candidates.some(
      (c) => c.length > placed.length && placed.every((p, i) => c[i] === p) && c[placed.length] === text,
    )
    if (!fits) {
      playWrong()
      setWrongFlash(chunkIdx)
      setTimeout(() => setWrongFlash(null), 500)
      return
    }
    playCorrect()
    const timer = landTimers.current.get(chunkIdx)
    if (timer) clearTimeout(timer)
    landTimers.current.delete(chunkIdx)
    const next = [...placed, text]
    setPlaced(next)
    if (next.length === item.chunks.length) {
      setFeedback('correct')
      advance(true)
    }
  }

  const placedTexts = new Set(placed)
  // A chunk is still airborne if its text hasn't been placed yet. Duplicate
  // chunk texts don't exist in the content, so text identity is safe.
  const airborne = displayOrder.filter((chunkIdx) => !placedTexts.has(item.chunks[chunkIdx]))

  return (
    <GameChrome index={index} total={items.length}>
      <p className="mt-3 text-center text-sm font-semibold text-slate-300">{item.prompt}</p>

      {/* rain area */}
      <div className="relative mt-2 flex-1 overflow-hidden">
        {feedback === 'floor' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center">
            <p className="text-sm font-semibold text-rose-400">It hit the floor!</p>
            <p className="mt-2 text-lg font-bold text-emerald-400">{correctSentence}</p>
            {item.explanation && <p className="mt-2 text-sm text-slate-400">{item.explanation}</p>}
          </div>
        )}
        {feedback !== 'floor' &&
          airborne.map((chunkIdx) => {
            const pos = displayOrder.indexOf(chunkIdx)
            const lane = pos % 2 === 0 ? '6%' : '52%'
            return (
              <button
                key={chunkIdx}
                onClick={() => tap(chunkIdx)}
                className={`absolute max-w-[44%] rounded-xl border px-3 py-2.5 text-left text-base font-semibold transition-colors active:scale-95 ${
                  wrongFlash === chunkIdx
                    ? 'border-rose-500 bg-rose-500/15 text-rose-300'
                    : 'border-slate-700 bg-slate-900 text-slate-100'
                }`}
                style={{
                  left: lane,
                  top: falling && feedback === null ? '88%' : '-12%',
                  transitionProperty: 'top, border-color, background-color',
                  transitionDuration: `${fallMs}ms, 150ms, 150ms`,
                  transitionTimingFunction: 'linear',
                  transitionDelay: `${pos * STAGGER_MS}ms, 0ms, 0ms`,
                }}
              >
                {item.chunks[chunkIdx]}
              </button>
            )
          })}
      </div>

      {/* answer row */}
      <div className="mt-2 flex min-h-14 flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-slate-800 bg-slate-900 p-3">
        {placed.length === 0 ? (
          <p className="text-xs text-slate-600">Tap the falling chunks in sentence order</p>
        ) : (
          placed.map((text, i) => (
            <span
              key={i}
              className={`rounded-lg border px-2.5 py-1 text-base font-semibold ${
                feedback === 'correct'
                  ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-400/50 bg-amber-400/10 text-slate-100'
              }`}
            >
              {text}
            </span>
          ))
        )}
      </div>
    </GameChrome>
  )
}
