import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import type { Pack } from '../lib/types'

interface PackRow extends Pack {
  words: { count: number }[]
}

export default function Packs() {
  const { session } = useAuth()
  const [packs, setPacks] = useState<PackRow[]>([])
  const [active, setActive] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!session) return
    Promise.all([
      supabase.from('packs').select('*, words(count)').order('level').order('name'),
      supabase.from('user_pack_state').select('pack_id, active').eq('user_id', session.user.id),
    ]).then(([packsRes, stateRes]) => {
      setPacks((packsRes.data as PackRow[]) ?? [])
      setActive(new Set((stateRes.data ?? []).filter((s) => s.active).map((s) => s.pack_id)))
      setLoading(false)
    })
  }, [session])

  async function toggle(packId: string) {
    if (!session) return
    const nowActive = !active.has(packId)
    const next = new Set(active)
    if (nowActive) next.add(packId)
    else next.delete(packId)
    setActive(next)
    await supabase
      .from('user_pack_state')
      .upsert({ user_id: session.user.id, pack_id: packId, active: nowActive })
  }

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-100">Word packs</h1>
          <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">Home</Link>
        </div>
        <p className="mt-1 text-sm text-slate-400">Active packs feed your learning queue.</p>

        {loading ? (
          <p className="mt-8 text-slate-400">Loading packs...</p>
        ) : (
          <div className="mt-6 space-y-3">
            {packs.map((pack) => {
              const isActive = active.has(pack.id)
              const wordCount = pack.words[0]?.count ?? 0
              return (
                <button
                  key={pack.id}
                  onClick={() => void toggle(pack.id)}
                  className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition active:scale-[0.98] ${
                    isActive ? 'border-amber-400/50 bg-amber-400/5' : 'border-slate-800 bg-slate-900'
                  }`}
                >
                  <div>
                    <p className="font-semibold text-slate-200">{pack.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Level {pack.level} · {wordCount} words
                      {pack.owner_id ? ' · personal' : ''}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      isActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isActive ? 'Active' : 'Off'}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
