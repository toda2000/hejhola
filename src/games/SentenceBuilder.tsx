import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { SENTENCES } from '../content/sentences'
import type { SentenceItem } from '../content/sentences'
import { COMPLETION_BONUS_XP, finishGame, shuffleArr } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useLangs } from './common'

const ROUND = 8
const SECONDS_PER_SENTENCE = 30

type Feedback = 'correct' | 'wrong' | 'timeout' | null

export default function SentenceBuilder() {
  const { session } = useAuth()
  const { target } = useLangs()
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [items, setItems] = useState<SentenceItem[]>([])
  const [index, setIndex] = useState(0)
  const [order, setOrder] = useState<number[]>([]) // shuffled chunk indices, tray order
  const [placed, setPlaced] = useState<number[]>([]) // indices into `order`
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [timerOn, setTimerOn] = useState(false)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())
  const missTimer = useRef<number | null>(null)

  useEffect(() => {
    const pool = SENTENCES.filter((s) => s.lang === target)
    const round = shuffleArr(pool).slice(0, ROUND)
    setItems(round)
    setPhase(round.length === 0 ? 'empty' : 'playing')
    startedAt.current = Date.now()
  }, [target])

  const item = items[index]

  // New sentence: shuffle the tray (never into the already-correct order)
  // and arm the timer.
  useEffect(() => {
    if (phase !== 'playing' || !item) return
    const indices = item.chunks.map((_, i) => i)
    let shuffled = shuffleArr(indices)
    for (let tries = 0; tries < 10 && shuffled.every((v, i) => v === i); tries++) {
      shuffled = shuffleArr(indices)
    }
    setOrder(shuffled)
    setPlaced([])
    setFeedback(null)
    setTimerOn(false)
    requestAnimationFrame(() => requestAnimationFrame(() => setTimerOn(true)))
    missTimer.current = window.setTimeout(() => resolve(false, 'timeout'), SECONDS_PER_SENTENCE * 1000)
    return () => {
      if (missTimer.current) clearTimeout(missTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index, item?.id])

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (phase === 'empty') return <EmptyScreen message="No sentences for your language yet." />
  if (phase === 'done') return <ResultScreen stats={stats} />
  if (!item) return null

  const correctSentence = item.chunks.join(' ')

  function resolve(correct: boolean, kind: Exclude<Feedback, null> = correct ? 'correct' : 'wrong') {
    if (!session || feedback !== null) return
    if (missTimer.current) clearTimeout(missTimer.current)
    if (correct) playCorrect()
    else playWrong()
    setFeedback(kind)
    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (correct ? 1 : 0),
      xp: stats.xp + (correct ? 2 : 0),
    }
    setTimeout(() => {
      if (index + 1 >= items.length) {
        const finalStats = { ...nextStats, xp: nextStats.xp + COMPLETION_BONUS_XP }
        setStats(finalStats)
        finishGame(session.user.id, 'builder', finalStats.correct, finalStats.xp, startedAt.current)
        setPhase('done')
      } else {
        setStats(nextStats)
        setIndex(index + 1)
      }
    }, correct ? 700 : 2600)
  }

  function place(trayPos: number) {
    if (placed.includes(trayPos) || feedback !== null) return
    const next = [...placed, trayPos]
    setPlaced(next)
    if (next.length === item.chunks.length) {
      const attempt = next.map((p) => item.chunks[order[p]]).join(' ')
      const accepted = [correctSentence, ...(item.alsoCorrect ?? []).map((alt) => alt.join(' '))]
      resolve(accepted.includes(attempt))
    }
  }

  return (
    <GameChrome index={index} total={items.length}>
      {/* per-sentence timer */}
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-sky-400"
          style={{
            width: timerOn && feedback === null ? '0%' : '100%',
            transition: timerOn && feedback === null ? `width ${SECONDS_PER_SENTENCE}s linear` : 'none',
          }}
        />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">Build the sentence</p>
        <p className="mt-2 text-center text-lg font-semibold text-slate-300">{item.prompt}</p>

        {/* answer area */}
        <div className="mt-6 flex min-h-12 w-full flex-wrap items-center justify-center gap-2">
          {feedback !== null && feedback !== 'correct' ? (
            <p className="text-center text-xl font-bold text-emerald-400">{correctSentence}</p>
          ) : placed.length === 0 ? (
            <p className="text-sm text-slate-600">Tap the chunks in order</p>
          ) : (
            placed.map((p) => (
              <span
                key={p}
                className={`rounded-lg border px-3 py-1.5 text-lg font-semibold ${
                  feedback === 'correct'
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-400/50 bg-amber-400/10 text-slate-100'
                }`}
              >
                {item.chunks[order[p]]}
              </span>
            ))
          )}
        </div>

        {feedback === 'timeout' && <p className="mt-3 text-sm font-semibold text-rose-400">Time ran out!</p>}
        {feedback !== null && feedback !== 'correct' && item.explanation && (
          <p className="mt-3 max-w-sm text-center text-sm text-slate-400">{item.explanation}</p>
        )}
        {feedback === 'correct' && item.explanation && (
          <p className="mt-3 max-w-sm text-center text-sm text-slate-500">{item.explanation}</p>
        )}
      </div>

      {/* chunk tray */}
      <div className="flex flex-wrap justify-center gap-2">
        {order.map((chunkIdx, trayPos) => (
          <button
            key={trayPos}
            onClick={() => place(trayPos)}
            disabled={placed.includes(trayPos) || feedback !== null}
            className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-lg font-semibold text-slate-100 transition active:scale-95 disabled:opacity-25"
          >
            {item.chunks[chunkIdx]}
          </button>
        ))}
      </div>
      <button
        onClick={() => setPlaced(placed.slice(0, -1))}
        disabled={placed.length === 0 || feedback !== null}
        className="mt-3 self-center rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-300 disabled:opacity-40"
      >
        Undo
      </button>
    </GameChrome>
  )
}
