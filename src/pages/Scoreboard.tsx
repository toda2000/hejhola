import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { fetchScoreboard } from '../lib/stats'
import type { ScoreboardEntry } from '../lib/stats'
import { fetchDuelHistory } from '../lib/duel'
import type { DuelHistoryEntry } from '../lib/duel'
import { ErrorNotice } from '../components/UI'
import { errorMessage } from '../lib/data'
import { LANGUAGE_NAMES } from '../lib/types'

export default function Scoreboard() {
  const { session } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [entries, setEntries] = useState<ScoreboardEntry[] | null>(null)
  const [history, setHistory] = useState<DuelHistoryEntry[]>([])

  useEffect(() => {
    setError(null)
    void Promise.all([fetchScoreboard(), fetchDuelHistory()]).then(([e, h]) => { setEntries(e); setHistory(h) }).catch(e => setError(errorMessage(e)))
  }, [attempt])

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-100">Learning together</h1>
          <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">Home</Link>
        </div>
        <p className="mt-1 text-sm text-slate-400">This week's XP decides the crown.</p>

        {error ? <ErrorNotice message={error} retry={() => setAttempt(v => v + 1)} /> : entries === null ? (
          <p className="mt-8 text-slate-400">Loading...</p>
        ) : entries.length < 2 ? (
          <p className="mt-8 text-sm text-slate-400">
            The scoreboard needs both of you. The second account shows up here after its first session.
          </p>
        ) : null}

        {entries && (
          <div className="mt-6 grid grid-cols-2 gap-3">
            {entries.map((entry, i) => {
              const isMe = entry.profile.id === session?.user.id
              const leading = i === 0 && entry.stats.weekXp > 0
              return (
                <div
                  key={entry.profile.id}
                  className={`rounded-2xl border p-4 ${
                    leading ? 'border-amber-400/60 bg-amber-400/5' : 'border-slate-800 bg-slate-900'
                  }`}
                >
                  <p className="font-bold text-slate-100">
                    {entry.profile.display_name}
                    {isMe && <span className="text-slate-500"> (you)</span>}
                  </p>
                  <p className="text-xs text-slate-500">
                    learning {entry.profile.target_language ? LANGUAGE_NAMES[entry.profile.target_language] : '...'}
                  </p>
                  <p className="mt-3 text-3xl font-extrabold text-amber-400">{entry.stats.weekXp}</p>
                  <p className="text-xs text-slate-500">XP this week</p>
                  <div className="mt-3 space-y-1 text-sm text-slate-300">
                    <p>Level {entry.stats.level}</p>
                    <p>{entry.stats.streak} day streak</p>
                    <p>{entry.mastered} words mastered</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <Link
          to="/duel"
          className="mt-6 block rounded-2xl border border-rose-500/40 bg-rose-500/5 p-4 transition active:scale-[0.98]"
        >
          <p className="font-semibold text-rose-300">Daily duel</p>
          <p className="mt-0.5 text-sm text-slate-400">Same words, same games. Loser does the dishes.</p>
        </Link>

        {history.length > 0 && entries && entries.length >= 2 && (
          <div className="mt-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Duel history</p>
            <div className="mt-2 space-y-2">
              {history.map((duel) => {
                const [a, b] = entries
                const scoreA = duel.totals.get(a.profile.id) ?? 0
                const scoreB = duel.totals.get(b.profile.id) ?? 0
                const winner = !duel.complete
                  ? 'In progress'
                  : scoreA === scoreB
                    ? 'Draw'
                    : scoreA > scoreB
                      ? `${a.profile.display_name} won`
                      : `${b.profile.display_name} won`
                return (
                  <div
                    key={duel.week}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm"
                  >
                    <span className="text-slate-400">{duel.week}</span>
                    <span className="text-slate-300">
                      {scoreA} - {scoreB}
                    </span>
                    <span className={duel.complete ? 'font-semibold text-slate-200' : 'text-slate-500'}>{winner}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
