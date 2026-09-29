import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { COMPLETION_BONUS_XP, buildRound, finishGame, logAnswer, shuffleArr } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { speak } from '../lib/tts'
import type { Word } from '../lib/types'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useLangs } from './common'

const ROUND = 15

interface Question {
  wordId: string
  display: string
  answer: string
  choices: string[]
}

// Swedish questions come from the annotated sv_article column; Spanish
// articles are parsed straight out of the stored es text ("la casa").
function toQuestion(word: Word, target: 'sv' | 'es'): Question | null {
  if (target === 'sv') {
    if (!word.sv_article || word.sv.includes(' ')) return null
    return { wordId: word.id, display: word.sv, answer: word.sv_article, choices: ['en', 'ett'] }
  }
  const match = word.es.match(/^(el|la|los|las)\s+(.+)$/i)
  if (!match) return null
  return { wordId: word.id, display: match[2], answer: match[1].toLowerCase(), choices: ['el', 'la', 'los', 'las'] }
}

// No SRS writes here: knowing "ett" is article skill, not translation
// recall, so it should not move a word's review schedule.
export default function Articles() {
  const { session } = useAuth()
  const { target } = useLangs()
  const [phase, setPhase] = useState<'loading' | 'empty' | 'playing' | 'done'>('loading')
  const [questions, setQuestions] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [misses, setMisses] = useState<Question[]>([])
  const [stats, setStats] = useState({ answered: 0, correct: 0, xp: 0 })
  const startedAt = useRef(Date.now())

  useEffect(() => {
    if (!session) return
    buildRound(session.user.id, 0)
      .then((round) => {
        const qs = shuffleArr(
          round.pool.map((w) => toQuestion(w, target)).filter(Boolean) as Question[],
        ).slice(0, ROUND)
        setQuestions(qs)
        setPhase(qs.length < 4 ? 'empty' : 'playing')
        startedAt.current = Date.now()
      })
      .catch(() => setPhase('empty'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id])

  // Speak the noun as each question appears; the article stays hidden.
  useEffect(() => {
    if (phase !== 'playing') return
    const q = questions[index]
    if (q) speak(q.display, target)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase])

  if (phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (phase === 'empty') {
    return <EmptyScreen message="Not enough nouns with article data in your active packs." />
  }

  if (phase === 'done') {
    return (
      <ResultScreen stats={stats} summary={`${stats.correct} of ${stats.answered} · best streak ${bestStreak}`}>
        {misses.length > 0 && (
          <div className="mt-5 w-full max-w-xs">
            <p className="text-sm font-semibold text-slate-400">Worth another look:</p>
            <div className="mt-2 space-y-1.5">
              {misses.map((m) => (
                <p key={m.display} className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-slate-300">
                  <span className="font-bold text-amber-300">{m.answer}</span> {m.display}
                </p>
              ))}
            </div>
          </div>
        )}
      </ResultScreen>
    )
  }

  const question = questions[index]

  function choose(article: string) {
    if (!session || picked !== null) return
    const correct = article === question.answer
    if (correct) playCorrect()
    else playWrong()
    logAnswer(session.user.id, question.wordId, correct, 'articles', 0)
    setPicked(article)
    const nextStreak = correct ? streak + 1 : 0
    setStreak(nextStreak)
    setBestStreak(Math.max(bestStreak, nextStreak))
    if (!correct) setMisses((m) => [...m, question])
    const nextStats = {
      answered: stats.answered + 1,
      correct: stats.correct + (correct ? 1 : 0),
      xp: stats.xp + (correct ? 1 : 0),
    }
    setTimeout(() => {
      setPicked(null)
      if (index + 1 >= questions.length) {
        const finalStats = { ...nextStats, xp: nextStats.xp + COMPLETION_BONUS_XP }
        setStats(finalStats)
        finishGame(session.user.id, 'articles', finalStats.correct, finalStats.xp, startedAt.current)
        setPhase('done')
      } else {
        setStats(nextStats)
        setIndex(index + 1)
      }
    }, correct ? 350 : 1100)
  }

  return (
    <GameChrome index={index} total={questions.length}>
      <div className="flex flex-1 flex-col items-center justify-center">
        {streak >= 3 && <p className="text-sm font-bold text-orange-400">{streak} in a row!</p>}
        <p className="mt-2 text-sm text-slate-500">Which article?</p>
        <p className="mt-3 text-center text-4xl font-bold text-slate-100">
          {picked !== null && (
            <span className={picked === question.answer ? 'text-emerald-400' : 'text-emerald-300'}>
              {question.answer}{' '}
            </span>
          )}
          {question.display}
        </p>
        <button
          onClick={() => speak(question.display, target)}
          className="mt-4 flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-slate-800 transition active:scale-90"
          aria-label="Hear the word"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-slate-300">
            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
          </svg>
        </button>
      </div>

      <div className={`grid gap-2 ${question.choices.length === 2 ? 'grid-cols-2' : 'grid-cols-4'}`}>
        {question.choices.map((choice) => {
          let style = 'border-slate-700 bg-slate-900 text-slate-200'
          if (picked !== null) {
            if (choice === question.answer) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
            else if (choice === picked) style = 'border-rose-500 bg-rose-500/15 text-rose-300'
            else style = 'border-slate-800 bg-slate-900 text-slate-500'
          }
          return (
            <button
              key={choice}
              onClick={() => choose(choice)}
              className={`rounded-xl border py-5 text-xl font-bold transition active:scale-95 ${style}`}
            >
              {choice}
            </button>
          )
        })}
      </div>
    </GameChrome>
  )
}
