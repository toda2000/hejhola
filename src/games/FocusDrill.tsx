import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { fetchStarredWords, fetchTrickyWords } from '../lib/focus'
import type { FocusWord } from '../lib/focus'
import { COMPLETION_BONUS_XP, finishGame, shuffleArr, submitAnswer } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { XP_PER_GRADE, isCorrect } from '../lib/srs'
import { isAnswerCorrect } from '../lib/text'
import { speak } from '../lib/tts'
import { LANGUAGE_NAMES } from '../lib/types'
import type { Grade } from '../lib/types'
import { CenterScreen, GameChrome, ResultScreen, useLangs } from './common'

// One typing drill, two word sources: your most-failed words or your
// starred favorites. Real SRS reviews either way; drilling a struggling
// word early is the point.
export default function FocusDrill({ mode }: { mode: 'tricky' | 'starred' }) {
  const { session } = useAuth()
  const { target, native } = useLangs()
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [items, setItems] = useState<FocusWord[]>([])
  const [index, setIndex] = useState(0)
  const [input, setInput] = useState('')
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())
  const shownAt = useRef(Date.now())

  useEffect(() => {
    if (!session) return
    const fetcher = mode === 'tricky' ? fetchTrickyWords(session.user.id) : fetchStarredWords(session.user.id)
    fetcher
      .then((words) => {
        const round = mode === 'tricky' ? words : shuffleArr(words).slice(0, 10)
        setItems(round)
        setPhase(round.length === 0 ? 'empty' : 'playing')
        startedAt.current = Date.now()
        shownAt.current = Date.now()
      })
      .catch(() => setPhase('empty'))
  }, [session, mode])

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>

  if (phase === 'empty') {
    return (
      <CenterScreen>
        <p className="text-lg font-semibold text-slate-200">
          {mode === 'tricky' ? 'No tricky words!' : 'No starred words yet'}
        </p>
        <p className="mt-2 max-w-xs text-sm text-slate-400">
          {mode === 'tricky'
            ? 'Nothing here until a word trips you up a few times. Keep playing.'
            : 'Star words in any pack (Word packs, open a pack, tap the star) and they show up here.'}
        </p>
        <Link to="/" className="mt-8 rounded-xl bg-slate-800 px-6 py-3 font-semibold text-slate-200">Back home</Link>
      </CenterScreen>
    )
  }

  if (phase === 'done') return <ResultScreen stats={stats} />

  const current = items[index]
  const expected = current.word[target]

  function advance(grade: Grade) {
    if (!session) return
    submitAnswer(session.user.id, { word: current.word, srs: current.srs }, grade, mode, Date.now() - shownAt.current)
    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (isCorrect(grade) ? 1 : 0),
      xp: stats.xp + XP_PER_GRADE[grade],
    }
    if (index + 1 >= items.length) {
      const finalStats = { ...nextStats, xp: nextStats.xp + COMPLETION_BONUS_XP }
      setStats(finalStats)
      finishGame(session.user.id, mode, finalStats.correct, finalStats.xp, startedAt.current)
      setPhase('done')
    } else {
      setStats(nextStats)
      setIndex(index + 1)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (feedback !== null || input.trim() === '') return
    const correct = isAnswerCorrect(input, expected)
    if (correct) playCorrect()
    else playWrong()
    setFeedback(correct ? 'correct' : 'wrong')
    // Reveal is when the target word appears, so hear how it's pronounced.
    speak(expected, target)
    setTimeout(() => {
      setFeedback(null)
      setInput('')
      shownAt.current = Date.now()
      advance(correct ? 'good' : 'again')
    }, correct ? 600 : 1800)
  }

  return (
    <GameChrome index={index} total={items.length}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">
          {mode === 'tricky' ? `Missed ${current.lapses} ${current.lapses === 1 ? 'time' : 'times'} before` : 'Starred word'}
        </p>
        <p className="mt-3 text-center text-3xl font-bold text-slate-100">{current.word[native]}</p>
        {feedback === 'correct' && <p className="mt-4 text-lg font-semibold text-emerald-400">{expected}</p>}
        {feedback === 'wrong' && (
          <p className="mt-4 text-lg font-semibold text-rose-400">
            Correct: <span className="text-emerald-300">{expected}</span>
          </p>
        )}
      </div>

      <form onSubmit={submit} className="space-y-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={`Type it in ${LANGUAGE_NAMES[target]}...`}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-4 text-lg text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          disabled={feedback !== null || input.trim() === ''}
          className="w-full rounded-xl bg-amber-400 py-4 font-semibold text-slate-950 transition active:scale-95 disabled:opacity-40"
        >
          Check
        </button>
      </form>
    </GameChrome>
  )
}
