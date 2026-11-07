import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import LearningActivity from '../components/LearningActivity'
import { useAuth } from '../auth/AuthProvider'
import { fetchTrickyWords } from '../lib/focus'
import type { FocusWord } from '../lib/focus'
import { ErrorNotice } from '../components/UI'
import { errorMessage, fetchAll } from '../lib/data'
import { supabase } from '../lib/supabase'
import { useLangs } from '../games/common'

const GAME_NAMES: Record<string, string> = {
  flashcards: 'Flashcards',
  multiple_choice: 'Multiple choice',
  type_translation: 'Type it',
  fill_blank: 'Fill the blank',
  hear_pick: 'Hear and pick',
  dictation: 'Dictation',
  memory: 'Memory match',
  scramble: 'Scramble',
  blitz: 'Blitz',
  falling: 'Falling words',
  hangman: 'Hangman',
  duel: 'Duel',
  tricky: 'Tricky words',
  starred: 'Starred words',
  articles: 'Articles',
}

interface DayBar {
  key: string
  label: string
  count: number
}

interface GameAccuracy {
  game: string
  correct: number
  total: number
}

interface WeekBar {
  label: string
  count: number
}

export default function Progress() {
  const { session } = useAuth()
  const userId = session?.user.id
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const { target, native } = useLangs()
  const [days, setDays] = useState<DayBar[] | null>(null)
  const [games, setGames] = useState<GameAccuracy[]>([])
  const [weeks, setWeeks] = useState<WeekBar[]>([])
  const [tricky, setTricky] = useState<FocusWord[]>([])
  const [wordsStarted, setWordsStarted] = useState(0)
  const [pickedDay, setPickedDay] = useState<DayBar | null>(null)

  useEffect(() => {
    if (!userId) return
    setError(null); setDays(null)
    const since30 = new Date()
    since30.setDate(since30.getDate() - 29)
    since30.setHours(0, 0, 0, 0)
    const since8w = new Date()
    since8w.setDate(since8w.getDate() - 7 * 8)

    void Promise.all([
      fetchAll<{ created_at: string; correct: boolean; game_type: string }>((from, to) => supabase.from('review_log').select('created_at, correct, game_type').eq('user_id', userId).gte('created_at', since30.toISOString()).order('created_at').order('id').range(from, to)),
      fetchAll<{ created_at: string }>((from, to) => supabase.from('srs_state').select('created_at').eq('user_id', userId).order('word_id').range(from, to)),
      fetchTrickyWords(userId, 10),
    ]).then(([reviewsRes, srsRes, trickyWords]) => {
      const reviews = reviewsRes

      // Reviews per day, last 30 days including empty days.
      const perDay = new Map<string, number>()
      for (const r of reviews) {
        const k = dayKey(new Date(r.created_at))
        perDay.set(k, (perDay.get(k) ?? 0) + 1)
      }
      const dayBars: DayBar[] = []
      for (let i = 29; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        dayBars.push({
          key: dayKey(d),
          label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
          count: perDay.get(dayKey(d)) ?? 0,
        })
      }
      setDays(dayBars)

      // Accuracy per game, games with at least 5 answers.
      const perGame = new Map<string, GameAccuracy>()
      for (const r of reviews) {
        const g = perGame.get(r.game_type) ?? { game: r.game_type, correct: 0, total: 0 }
        g.total += 1
        if (r.correct) g.correct += 1
        perGame.set(r.game_type, g)
      }
      setGames(
        [...perGame.values()]
          .sort((a, b) => b.correct / b.total - a.correct / a.total),
      )

      // New words started per week, last 8 weeks.
      const srsRows = srsRes
      setWordsStarted(srsRows.length)
      const perWeek = new Map<string, number>()
      for (const s of srsRows) {
        const d = new Date(s.created_at)
        if (d < since8w) continue
        const k = weekKey(d)
        perWeek.set(k, (perWeek.get(k) ?? 0) + 1)
      }
      const weekBars: WeekBar[] = []
      for (let i = 7; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - 7 * i)
        const k = weekKey(d)
        weekBars.push({ label: k, count: perWeek.get(k) ?? 0 })
      }
      setWeeks(weekBars)

      setTricky(trickyWords)
    }).catch(e => setError(errorMessage(e)))
  }, [userId, attempt])

  const totalReviews = days?.reduce((s, d) => s + d.count, 0) ?? 0
  const overallAccuracy = games.reduce((s, g) => s + g.correct, 0) / Math.max(1, games.reduce((s, g) => s + g.total, 0))
  const maxDay = Math.max(1, ...(days ?? []).map((d) => d.count))
  const maxWeek = Math.max(1, ...weeks.map((w) => w.count))

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-100">Your progress</h1>
          <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">Home</Link>
        </div>
        <LearningActivity />

        {error ? <ErrorNotice message={error} retry={() => setAttempt(v => v + 1)} /> : days === null ? (
          <p className="mt-8 text-slate-400">Loading...</p>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <StatTile value={String(totalReviews)} label="Answers, 30 days" />
              <StatTile
                value={totalReviews > 0 ? `${Math.round(overallAccuracy * 100)}%` : '-'}
                label="Accuracy, 30 days"
              />
              <StatTile value={String(wordsStarted)} label="Words started" />
            </div>

            <Section title="Answers per day">
              {totalReviews === 0 ? (
                <Empty text="No answers in the last 30 days. Go play something." />
              ) : (
                <>
                  <div className="flex h-28 items-end gap-0.5">
                    {days.map((d) => (
                      <button
                        key={d.key}
                        onClick={() => setPickedDay(pickedDay?.key === d.key ? null : d)}
                        className="group flex h-full flex-1 items-end"
                        aria-label={`${d.label}: ${d.count} reviews`}
                      >
                        <div
                          className={`w-full rounded-t ${
                            pickedDay?.key === d.key ? 'bg-amber-300' : 'bg-amber-400/80 group-hover:bg-amber-300'
                          }`}
                          style={{ height: d.count === 0 ? 2 : `${Math.max(6, (d.count / maxDay) * 100)}%` }}
                        />
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 h-4 text-xs text-slate-400">
                    {pickedDay
                      ? `${pickedDay.label}: ${pickedDay.count} answers`
                      : `Tap a bar. Best day: ${maxDay} answers.`}
                  </p>
                </>
              )}
            </Section>

            <Section title="Accuracy by game">
              {games.length === 0 ? (
                <Empty text="Your first answers will appear here. Small samples can vary." />
              ) : (
                <div className="space-y-2.5">
                  {games.map((g) => {
                    const pct = Math.round((g.correct / g.total) * 100)
                    return (
                      <div key={g.game}>
                        <div className="flex items-baseline justify-between text-sm">
                          <span className="text-slate-300">{GAME_NAMES[g.game] ?? g.game}</span>
                          <span className="text-slate-400">
                            {pct}% <span className="text-slate-600">of {g.total}{g.total < 5 ? " · small sample" : ""}</span>
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div className="h-full rounded-full bg-amber-400/80" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Section>

            <Section title="New words per week">
              <div className="flex h-24 items-end gap-1.5">
                {weeks.map((w) => (
                  <div key={w.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    {w.count > 0 && w.count === maxWeek && (
                      <span className="text-xs text-slate-400">{w.count}</span>
                    )}
                    <div
                      className="w-full rounded-t bg-amber-400/80"
                      style={{ height: w.count === 0 ? 2 : `${Math.max(8, (w.count / maxWeek) * 75)}%` }}
                    />
                    <span className="text-[10px] text-slate-600">{w.label}</span>
                  </div>
                ))}
              </div>
            </Section>

            <Section title="Your trickiest words">
              {tricky.length === 0 ? (
                <Empty text="Nothing has tripped you up yet." />
              ) : (
                <>
                  <div className="space-y-2">
                    {tricky.map((t) => (
                      <div
                        key={t.word.id}
                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm"
                      >
                        <span className="text-slate-200">
                          {t.word[target]} <span className="text-slate-500">·</span>{' '}
                          <span className="text-slate-400">{t.word[native]}</span>
                        </span>
                        <span className="text-xs text-rose-400">
                          {t.lapses} {t.lapses === 1 ? 'miss' : 'misses'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <Link
                    to="/games/tricky"
                    className="mt-3 block rounded-xl bg-amber-400 py-3 text-center font-semibold text-slate-950 transition active:scale-95"
                  >
                    Drill these words
                  </Link>
                </>
              )}
            </Section>
          </>
        )}
      </div>
    </div>
  )
}

function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 text-center">
      <p className="text-xl font-extrabold text-slate-100">{value}</p>
      <p className="mt-0.5 text-[11px] leading-tight text-slate-500">{label}</p>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <div className="mt-2 rounded-2xl border border-slate-800 bg-slate-900 p-4">{children}</div>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="text-sm text-slate-500">{text}</p>
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function weekKey(d: Date): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - day + 3)
  const year = date.getUTCFullYear()
  const yearStart = new Date(Date.UTC(year, 0, 1))
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
  return `w${week}`
}
