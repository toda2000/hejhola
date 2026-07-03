import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { Confetti } from '../components/Confetti'
import { MASCOTS, Mascot, useMascotKind } from '../components/Mascot'
import { buildQueue } from '../lib/queue'
import { setSoundEnabled, soundEnabled } from '../lib/sound'
import { supabase } from '../lib/supabase'
import { fetchUserStats } from '../lib/stats'
import type { UserStats } from '../lib/stats'
import { useVoiceAvailable } from '../lib/tts'
import { LANGUAGE_NAMES } from '../lib/types'

const GAMES = [
  { path: '/flashcards', name: 'Flashcards', desc: 'The classic. Flip and grade yourself.' },
  { path: '/games/choice', name: 'Multiple choice', desc: 'Pick the right translation.' },
  { path: '/games/type', name: 'Type it', desc: 'Write the translation yourself.' },
  { path: '/games/blank', name: 'Fill the blank', desc: 'Complete the sentence.' },
  { path: '/games/memory', name: 'Memory match', desc: 'Find the Swedish-Spanish pairs.' },
  { path: '/games/scramble', name: 'Scramble', desc: 'Unscramble the letters.' },
  { path: '/games/blitz', name: 'Blitz', desc: '60 seconds, as many as you can.' },
  { path: '/games/falling', name: 'Falling words', desc: 'Catch the translation before it lands.' },
  { path: '/games/hangman', name: 'Hangman', desc: 'Guess the word letter by letter.' },
  { path: '/games/tricky', name: 'Tricky words', desc: 'Drill the words that keep escaping you.' },
  { path: '/games/starred', name: 'Starred words', desc: 'Practice your favorites.' },
  { path: '/games/articles', name: 'Articles', desc: 'en or ett? el or la? Fast rounds.' },
  { path: '/games/builder', name: 'Sentence builder', desc: 'Build real sentences from chunks.' },
  { path: '/games/boss', name: 'Boss fight', desc: 'Talk your way through a real situation.' },
  { path: '/games/rain', name: 'Word rain', desc: 'Catch the sentence before it hits the floor.' },
]

const LISTENING_GAMES = [
  { path: '/games/hear', name: 'Hear and pick', desc: 'Listen, then pick what you heard.' },
  { path: '/games/dictation', name: 'Dictation', desc: 'Listen and type it out.' },
]

export default function Home() {
  const { session, profile, signOut, refreshProfile } = useAuth()
  const mascot = useMascotKind()
  const [picking, setPicking] = useState(false)
  const [counts, setCounts] = useState<{ due: number; fresh: number } | null>(null)
  const [stats, setStats] = useState<UserStats | null>(null)
  const voiceAvailable = useVoiceAvailable(profile?.target_language ?? 'sv')
  const [sound, setSound] = useState(soundEnabled())
  const [milestone, setMilestone] = useState<number | null>(null)
  const [mascotError, setMascotError] = useState<string | null>(null)

  useEffect(() => {
    if (!session || !profile) return
    buildQueue(session.user.id)
      .then((q) => setCounts({ due: q.dueCount, fresh: q.newCount }))
      .catch(() => setCounts({ due: 0, fresh: 0 }))
    fetchUserStats(session.user.id, profile.daily_goal)
      .then((s) => {
        setStats(s)
        // Celebrate streak milestones once each.
        const hit = [100, 30, 7].find((m) => s.streak >= m)
        if (hit) {
          const key = `hejhola-streak-${session.user.id}`
          if (Number(localStorage.getItem(key) ?? 0) < hit) {
            localStorage.setItem(key, String(hit))
            setMilestone(hit)
            setTimeout(() => setMilestone(null), 4000)
          }
        }
      })
      .catch(() => setStats(null))
  }, [session, profile])

  if (!profile?.target_language) return null
  const total = counts ? counts.due + counts.fresh : null
  const goalPct = stats ? Math.min(100, Math.round((stats.todayXp / stats.dailyGoal) * 100)) : 0

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      {milestone && <Confetti />}
      {milestone && (
        <div className="fixed inset-x-0 top-6 z-50 mx-auto w-fit rounded-full border border-orange-400/60 bg-slate-900 px-5 py-2 text-sm font-bold text-orange-300 shadow-lg">
          {milestone} day streak!
        </div>
      )}
      <div className="mx-auto max-w-md">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setPicking(!picking)} aria-label="Choose your mascot">
              <Mascot kind={mascot} pose="idle" size={56} />
            </button>
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                <span className="text-amber-400">Hej</span>
                <span className="text-rose-400">Hola</span>
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {profile.display_name}, learning {LANGUAGE_NAMES[profile.target_language]}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <button onClick={() => void signOut()} className="text-xs text-slate-500 hover:text-slate-300">
              Sign out
            </button>
            <button
              onClick={() => {
                setSoundEnabled(!sound)
                setSound(!sound)
              }}
              className="text-xs text-slate-500 hover:text-slate-300"
            >
              Sound: {sound ? 'on' : 'off'}
            </button>
          </div>
        </div>

        {picking && (
          <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-sm font-semibold text-slate-300">Pick your study buddy</p>
            {mascotError && <p className="mt-1 text-xs text-rose-400">{mascotError}</p>}
            <div className="mt-3 grid grid-cols-4 gap-2">
              {MASCOTS.map((m) => (
                <button
                  key={m.kind}
                  onClick={async () => {
                    if (!session) return
                    const { error } = await supabase
                      .from('profiles')
                      .update({ mascot: m.kind })
                      .eq('id', session.user.id)
                    if (error) {
                      setMascotError(
                        error.code === '42703'
                          ? 'Database not updated yet: run migration 004_mascot.sql in Supabase.'
                          : error.message,
                      )
                      return
                    }
                    setMascotError(null)
                    await refreshProfile()
                    setPicking(false)
                  }}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2 transition active:scale-95 ${
                    mascot === m.kind ? 'border-amber-400 bg-amber-400/10' : 'border-slate-700 bg-slate-950'
                  }`}
                >
                  <Mascot kind={m.kind} pose="idle" size={44} />
                  <span className="text-xs text-slate-400">{m.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {stats && (
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-center">
              <p className="text-2xl font-extrabold text-amber-400">{stats.level}</p>
              <p className="mt-0.5 text-xs text-slate-500">Level</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-center">
              <p className="text-2xl font-extrabold text-orange-400">{stats.streak}</p>
              <p className="mt-0.5 text-xs text-slate-500">Day streak</p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-center">
              <p className="text-2xl font-extrabold text-slate-200">{stats.totalXp}</p>
              <p className="mt-0.5 text-xs text-slate-500">Total XP</p>
            </div>
          </div>
        )}

        {stats && (
          <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Today's goal</span>
              <span className={goalPct >= 100 ? 'font-semibold text-emerald-400' : 'text-slate-400'}>
                {stats.todayXp} / {stats.dailyGoal} XP
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${goalPct >= 100 ? 'bg-emerald-400' : 'bg-amber-400'}`}
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
        )}

        <Link
          to="/progress"
          className="mt-3 block rounded-2xl border border-slate-800 bg-slate-900 p-4 transition active:scale-[0.98]"
        >
          <p className="font-semibold text-slate-200">Your progress</p>
          <p className="mt-0.5 text-sm text-slate-400">Charts, accuracy, trickiest words.</p>
        </Link>

        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          {counts === null ? (
            <p className="text-sm text-slate-400">Checking your queue...</p>
          ) : total === 0 ? (
            <p className="text-sm text-slate-400">All caught up. Nothing due right now.</p>
          ) : (
            <p className="text-sm text-slate-300">
              <span className="font-semibold text-slate-100">{counts.due} due</span> and{' '}
              <span className="font-semibold text-slate-100">{counts.fresh} new</span> words in your queue.
            </p>
          )}
        </div>

        <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">Games</p>
        <div className="mt-2 space-y-3">
          {GAMES.map((g) => (
            <Link
              key={g.path}
              to={g.path}
              className="block rounded-2xl border border-slate-800 bg-slate-900 p-4 transition active:scale-[0.98]"
            >
              <p className="font-semibold text-slate-200">{g.name}</p>
              <p className="mt-0.5 text-sm text-slate-400">{g.desc}</p>
            </Link>
          ))}
        </div>

        {voiceAvailable && (
          <>
            <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">Listening</p>
            <div className="mt-2 space-y-3">
              {LISTENING_GAMES.map((g) => (
                <Link
                  key={g.path}
                  to={g.path}
                  className="block rounded-2xl border border-slate-800 bg-slate-900 p-4 transition active:scale-[0.98]"
                >
                  <p className="font-semibold text-slate-200">{g.name}</p>
                  <p className="mt-0.5 text-sm text-slate-400">{g.desc}</p>
                </Link>
              ))}
            </div>
          </>
        )}

        <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-slate-500">Together</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Link
            to="/scoreboard"
            className="rounded-2xl border border-slate-800 bg-slate-900 p-4 transition active:scale-[0.98]"
          >
            <p className="font-semibold text-slate-200">Scoreboard</p>
            <p className="mt-0.5 text-sm text-slate-400">Who's ahead this week.</p>
          </Link>
          <Link
            to="/duel"
            className="rounded-2xl border border-rose-500/40 bg-rose-500/5 p-4 transition active:scale-[0.98]"
          >
            <p className="font-semibold text-rose-300">Daily duel</p>
            <p className="mt-0.5 text-sm text-slate-400">Same words. One winner a day.</p>
          </Link>
        </div>

        <Link
          to="/packs"
          className="mt-6 block rounded-2xl border border-slate-800 bg-slate-900 p-4 transition active:scale-[0.98]"
        >
          <p className="font-semibold text-slate-200">Word packs</p>
          <p className="mt-0.5 text-sm text-slate-400">Manage packs, add your own words.</p>
        </Link>
      </div>
    </div>
  )
}
