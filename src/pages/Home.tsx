import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { buildQueue } from '../lib/queue'
import { LANGUAGE_NAMES } from '../lib/types'

export default function Home() {
  const { session, profile, signOut } = useAuth()
  const [counts, setCounts] = useState<{ due: number; fresh: number } | null>(null)

  useEffect(() => {
    if (!session) return
    buildQueue(session.user.id)
      .then((q) => setCounts({ due: q.dueCount, fresh: q.newCount }))
      .catch(() => setCounts({ due: 0, fresh: 0 }))
  }, [session])

  if (!profile?.target_language) return null
  const total = counts ? counts.due + counts.fresh : null

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      <div className="mx-auto max-w-md">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              <span className="text-amber-400">Hej</span>
              <span className="text-rose-400">Hola</span>
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {profile.display_name}, learning {LANGUAGE_NAMES[profile.target_language]}
            </p>
          </div>
          <button onClick={() => void signOut()} className="text-xs text-slate-500 hover:text-slate-300">
            Sign out
          </button>
        </div>

        <div className="mt-8 rounded-3xl border border-slate-800 bg-slate-900 p-6">
          {counts === null ? (
            <p className="text-slate-400">Checking your queue...</p>
          ) : total === 0 ? (
            <>
              <p className="text-lg font-semibold text-slate-200">All caught up</p>
              <p className="mt-1 text-sm text-slate-400">Nothing due right now. Nice work.</p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-slate-200">
                {counts.due} due, {counts.fresh} new
              </p>
              <p className="mt-1 text-sm text-slate-400">Cards waiting in your queue.</p>
            </>
          )}
          <Link
            to="/flashcards"
            className="mt-5 block rounded-xl bg-amber-400 py-3 text-center font-semibold text-slate-950 transition active:scale-95"
          >
            Start flashcards
          </Link>
        </div>

        <Link
          to="/packs"
          className="mt-4 block rounded-3xl border border-slate-800 bg-slate-900 p-6 transition active:scale-[0.98]"
        >
          <p className="font-semibold text-slate-200">Word packs</p>
          <p className="mt-1 text-sm text-slate-400">Choose what goes into your queue.</p>
        </Link>

        <p className="mt-10 text-center text-xs text-slate-600">
          More games, streaks, and the duel are on the way.
        </p>
      </div>
    </div>
  )
}
