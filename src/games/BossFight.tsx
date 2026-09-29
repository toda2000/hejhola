import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { BOSS_CHARACTERS, BossCharacter } from '../components/BossCharacter'
import { SCENARIOS } from '../content/scenarios'
import type { Scenario, ScenarioOption } from '../content/scenarios'
import { COMPLETION_BONUS_XP, finishGame, shuffleArr } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { CenterScreen, ResultScreen, useLangs } from './common'

const HEARTS = 3
const CORRECT_DELAY_MS = 1200
const WRONG_DELAY_MS = 2000
const STEP_SECONDS = 20

// Scripted dialogue trees, no SRS writes: this is situational speech
// practice, not word-pair recall, so it never touches review schedules.

function clearedKey(userId: string): string {
  return `hejhola-boss-cleared-${userId}`
}

function loadCleared(userId: string): Set<string> {
  try {
    const raw = localStorage.getItem(clearedKey(userId))
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

function markCleared(userId: string, scenarioId: string): void {
  const cleared = loadCleared(userId)
  cleared.add(scenarioId)
  localStorage.setItem(clearedKey(userId), JSON.stringify([...cleared]))
}

export default function BossFight() {
  const { session } = useAuth()
  const userId = session?.user.id
  const { target } = useLangs()
  const [scenario, setScenario] = useState<Scenario | null>(null)
  const [cleared, setCleared] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (userId) setCleared(loadCleared(userId))
  }, [userId])

  if (scenario) {
    return <Fight key={scenario.id} scenario={scenario} />
  }

  const list = SCENARIOS.filter((s) => s.lang === target)

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-100">Boss fight</h1>
          <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">Home</Link>
        </div>
        <p className="mt-1 text-sm text-slate-400">Talk your way through a real situation. Cleared badges are saved on this device.</p>

        <div className="mt-6 space-y-3">
          {list.map((s) => (
            <button
              key={s.id}
              onClick={() => setScenario(s)}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4 text-left transition active:scale-[0.98]"
            >
              <div>
                <p className="font-semibold text-slate-200">{s.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  vs {s.bossName} · {s.steps.length} exchanges
                </p>
              </div>
              {cleared.has(s.id) && (
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                  Cleared
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

interface Feedback {
  text: string
  kind: 'correct' | 'wrong'
}

// One scenario playthrough. Mounted with key={scenario.id} so switching
// scenarios from the picker always starts fresh.
function Fight({ scenario }: { scenario: Scenario }) {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [stepIndex, setStepIndex] = useState(0)
  const [round, setRound] = useState(0) // bumped to force a reshuffle without changing stepIndex
  const [hearts, setHearts] = useState(HEARTS)
  const [mistakeThisStep, setMistakeThisStep] = useState(false)
  const [perfectSteps, setPerfectSteps] = useState(0)
  const [npcLine, setNpcLine] = useState(() => pickLine(scenario.steps[0]))
  const [options, setOptions] = useState<ScenarioOption[]>(() => shuffleArr(scenario.steps[0].options))
  const [picked, setPicked] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [hintShown, setHintShown] = useState(false)
  const [outcome, setOutcome] = useState<'playing' | 'won' | 'lost'>('playing')
  const [timerOn, setTimerOn] = useState(false)
  const startedAt = useRef(Date.now())
  const finished = useRef(false)
  const stepTimer = useRef<number | null>(null)
  const answered = useRef(false)

  const step = scenario.steps[stepIndex]
  const totalXp = scenario.steps.length * 2 + COMPLETION_BONUS_XP

  // Every show of a step (mount, advance, or retry) gets a random NPC
  // variant, re-shuffled options, and a fresh answer timer, so a memorized
  // option order never carries over and stalling costs a heart.
  useEffect(() => {
    const s = scenario.steps[stepIndex]
    if (!s || outcome !== 'playing') return
    setNpcLine(pickLine(s))
    setOptions(shuffleArr(s.options))
    setFeedback(null)
    setHintShown(false)
    setPicked(null)
    setTimerOn(false)
    answered.current = false
    requestAnimationFrame(() => requestAnimationFrame(() => setTimerOn(true)))
    stepTimer.current = window.setTimeout(() => resolveTimeout(), STEP_SECONDS * 1000)
    return () => {
      if (stepTimer.current) clearTimeout(stepTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, round])

  useEffect(() => {
    setMistakeThisStep(false)
  }, [stepIndex])

  function restartScenario() {
    finished.current = false
    startedAt.current = Date.now()
    setStepIndex(0)
    setRound((r) => r + 1)
    setHearts(HEARTS)
    setMistakeThisStep(false)
    setPerfectSteps(0)
    setPicked(null)
    setFeedback(null)
    setHintShown(false)
    setOutcome('playing')
  }

  function finishScenario(finalPerfect: number) {
    if (!session || finished.current) return
    finished.current = true
    finishGame(session.user.id, 'boss', finalPerfect, totalXp, startedAt.current)
    markCleared(session.user.id, scenario.id)
    setOutcome('won')
  }

  // Ref-guarded because it fires from a timeout closure with stale state.
  function resolveTimeout() {
    if (answered.current || finished.current) return
    answered.current = true
    playWrong()
    setMistakeThisStep(true)
    setFeedback({ text: step.hint ? `Too slow! ${step.hint}` : 'Too slow!', kind: 'wrong' })
    setHearts((h) => {
      const nextHearts = h - 1
      setTimeout(() => {
        if (nextHearts <= 0) {
          setOutcome('lost')
        } else {
          setRound((r) => r + 1)
        }
      }, WRONG_DELAY_MS)
      return nextHearts
    })
  }

  function choose(idx: number) {
    if (picked !== null || outcome !== 'playing' || answered.current) return
    answered.current = true
    if (stepTimer.current) clearTimeout(stepTimer.current)
    const option = options[idx]
    setPicked(idx)

    if (option.correct) {
      playCorrect()
      if (option.reaction) setFeedback({ text: option.reaction, kind: 'correct' })
      setTimeout(
        () => {
          const nextPerfect = perfectSteps + (mistakeThisStep ? 0 : 1)
          if (stepIndex + 1 >= scenario.steps.length) {
            setPerfectSteps(nextPerfect)
            finishScenario(nextPerfect)
          } else {
            setPerfectSteps(nextPerfect)
            setStepIndex((i) => i + 1)
          }
        },
        option.reaction ? CORRECT_DELAY_MS : 400,
      )
      return
    }

    playWrong()
    const nextHearts = hearts - 1
    setMistakeThisStep(true)
    setHearts(nextHearts)
    setFeedback({ text: option.reaction ?? step.hint ?? 'Not quite.', kind: 'wrong' })
    setTimeout(() => {
      if (nextHearts <= 0) {
        setOutcome('lost')
      } else {
        setRound((r) => r + 1)
      }
    }, WRONG_DELAY_MS)
  }

  if (outcome === 'lost') {
    return (
      <CenterScreen>
        <p className="text-lg font-semibold text-slate-200">The conversation got away from you</p>
        <p className="mt-2 max-w-xs text-sm text-slate-400">
          {scenario.bossName} looked a bit confused. Want to give it another go?
        </p>
        <div className="mt-8 flex gap-3">
          <button
            onClick={restartScenario}
            className="rounded-xl bg-amber-400 px-6 py-3 font-semibold text-slate-950 transition active:scale-95"
          >
            Try again
          </button>
          <button
            onClick={() => navigate('/')}
            className="rounded-xl bg-slate-800 px-6 py-3 font-semibold text-slate-200 transition active:scale-95"
          >
            Home
          </button>
        </div>
      </CenterScreen>
    )
  }

  if (outcome === 'won') {
    const flawless = perfectSteps === scenario.steps.length
    return (
      <ResultScreen
        stats={{ answered: scenario.steps.length, correct: perfectSteps, xp: totalXp }}
        summary={`${scenario.bossName} is impressed!`}
      >
        <p className="mt-2 text-sm text-slate-400">
          {flawless
            ? 'Flawless conversation, no mistakes.'
            : `${perfectSteps} of ${scenario.steps.length} exchanges perfect.`}
        </p>
      </ResultScreen>
    )
  }

  const remaining = scenario.steps.length - stepIndex

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 px-6 pb-8 pt-6">
      <div className="flex items-center justify-between text-sm text-slate-400">
        <Link to="/" className="rounded-lg px-2 py-1 hover:text-slate-200">Quit</Link>
        <div className="flex gap-1">
          {Array.from({ length: HEARTS }, (_, i) => (
            <HeartIcon key={i} filled={i < hearts} />
          ))}
        </div>
      </div>

      <div className="mt-3">
        <p className="text-xs text-slate-500">{scenario.bossName}'s patience</p>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-rose-400 transition-all"
            style={{ width: `${(remaining / scenario.steps.length) * 100}%` }}
          />
        </div>
        {/* answer timer */}
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-sky-400"
            style={{
              width: timerOn && picked === null && feedback === null ? '0%' : '100%',
              transition:
                timerOn && picked === null && feedback === null ? `width ${STEP_SECONDS}s linear` : 'none',
            }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="flex w-full flex-col items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900 px-6 py-8 text-center">
          {(() => {
            const expression = feedback === null ? 'neutral' : feedback.kind === 'correct' ? 'happy' : 'sad'
            const character = BOSS_CHARACTERS[scenario.id]
            return character ? (
              <BossCharacter kind={character} expression={expression} />
            ) : (
              <BossFace expression={expression} />
            )
          })()}
          <p className="text-sm font-semibold text-rose-300">{scenario.bossName}</p>
          <p className="mt-2 text-xl font-semibold text-slate-100">{npcLine}</p>
          {feedback && (
            <p className={`mt-3 text-sm ${feedback.kind === 'correct' ? 'text-emerald-400' : 'text-rose-400'}`}>
              {feedback.text}
            </p>
          )}
        </div>

        {step.hint && feedback === null && (
          hintShown ? (
            <p className="mt-3 text-center text-xs text-slate-500">{step.hint}</p>
          ) : (
            <button
              onClick={() => setHintShown(true)}
              className="mt-3 text-xs text-slate-500 underline transition hover:text-slate-300"
            >
              Need a hint?
            </button>
          )
        )}
      </div>

      <div className="grid gap-2">
        {options.map((option, idx) => {
          let style = 'border-slate-700 bg-slate-900 text-slate-200'
          if (picked !== null) {
            if (option.correct) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
            else if (idx === picked) style = 'border-rose-500 bg-rose-500/15 text-rose-300'
            else style = 'border-slate-800 bg-slate-900 text-slate-500'
          }
          return (
            <button
              key={idx}
              onClick={() => choose(idx)}
              disabled={picked !== null}
              className={`rounded-xl border px-4 py-4 text-left text-base font-semibold transition active:scale-[0.98] ${style}`}
            >
              {option.text}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function pickLine(step: Scenario['steps'][number]): string {
  const lines = [step.npc, ...(step.npcVariants ?? [])]
  return lines[Math.floor(Math.random() * lines.length)]
}

type Expression = 'neutral' | 'happy' | 'sad'

// A generic (not per-boss) expressive face: a wrong-answer streak between
// two boss fights always passes through 'neutral' first (feedback resets
// on every step change and retry), so the CSS animation class is added
// fresh each time and replays without needing a remount/key trick.
function BossFace({ expression }: { expression: Expression }) {
  const animationClass =
    expression === 'happy' ? 'animate-boss-happy' : expression === 'sad' ? 'animate-boss-sad' : ''
  return (
    <div
      className={`flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/20 ${animationClass}`}
    >
      <svg viewBox="0 0 24 24" className="h-8 w-8 stroke-rose-300" fill="none" strokeWidth="1.6" strokeLinecap="round">
        {expression === 'sad' ? (
          <>
            <path d="M6.5 8 L9.5 9" />
            <path d="M17.5 8 L14.5 9" />
            <circle cx="9" cy="11.5" r="1" fill="#fda4af" stroke="none" />
            <circle cx="15" cy="11.5" r="1" fill="#fda4af" stroke="none" />
            <path d="M8 16 Q12 12 16 16" />
          </>
        ) : expression === 'happy' ? (
          <>
            <path d="M7 10.5 Q9 8.5 11 10.5" />
            <path d="M13 10.5 Q15 8.5 17 10.5" />
            <path d="M8 14 Q12 18 16 14" />
          </>
        ) : (
          <>
            <circle cx="9" cy="10" r="1" fill="#fda4af" stroke="none" />
            <circle cx="15" cy="10" r="1" fill="#fda4af" stroke="none" />
            <path d="M9 15 L15 15" />
          </>
        )}
      </svg>
    </div>
  )
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-5 w-5 ${filled ? 'fill-rose-400' : 'fill-none stroke-slate-700'}`}
      strokeWidth="1.8"
    >
      <path d="M12 20s-7-4.5-9.5-9C1 7.5 2.5 4 6 4c2 0 3.5 1.2 4 2.5C10.5 5.2 12 4 14 4c3.5 0 5 3.5 3.5 7C19 15.5 12 20 12 20z" />
    </svg>
  )
}
