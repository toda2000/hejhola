import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ErrorNotice } from '../components/UI'
import { errorMessage } from '../lib/data'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { fetchTierMastery } from '../lib/stats'
import type { TierMastery } from '../lib/stats'
import type { Pack } from '../lib/types'

interface PackRow extends Pack {
  words: { count: number }[]
}

export default function Packs() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const userId = session?.user.id
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [packs, setPacks] = useState<PackRow[]>([])
  const [active, setActive] = useState<Set<string>>(new Set())
  const [tiers, setTiers] = useState<Map<number, TierMastery>>(new Map())
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPersonal, setNewPersonal] = useState(true)

  const load = useCallback(async () => {
    if (!userId) return
    setError(null)
    setLoading(true)
    try {
      const [packsRes, stateRes] = await Promise.all([
        supabase
          .from('packs')
          .select('*, words(count)')
          .order('level')
          .order('name'),
        supabase
          .from('user_pack_state')
          .select('pack_id, active')
          .eq('user_id', userId!),
      ])
      if (packsRes.error) throw packsRes.error
      if (stateRes.error) throw stateRes.error
      const rows = (packsRes.data as PackRow[]) ?? []
      setPacks(rows)
      setActive(
        new Set(
          (stateRes.data ?? []).filter((s) => s.active).map((s) => s.pack_id),
        ),
      )
      setTiers(await fetchTierMastery(userId!, rows))
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load])

  async function toggle(packId: string) {
    if (!userId || busy) return
    setBusy(true)
    setError(null)
    try {
      const nowActive = !active.has(packId)
      const result = await supabase
        .from('user_pack_state')
        .upsert({ user_id: userId, pack_id: packId, active: nowActive })
      if (result.error) throw result.error
      setActive((old) => {
        const next = new Set(old)
        if (nowActive) next.add(packId)
        else next.delete(packId)
        return next
      })
    } catch (e) {
      setError(errorMessage(e, 'Your collection setting could not be saved.'))
    } finally {
      setBusy(false)
    }
  }

  async function createPack(e: FormEvent) {
    e.preventDefault()
    if (!userId || busy || !newName.trim()) return
    setBusy(true)
    setError(null)
    try {
      const slug = `${newName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 7)}`
      const { data, error: createError } = await supabase
        .from('packs')
        .insert({
          slug,
          name: newName.trim(),
          category: 'custom',
          level: 1,
          owner_id: newPersonal ? userId! : null,
        })
        .select()
        .single()
      if (createError) throw createError
      if (data) {
        const state = await supabase
          .from('user_pack_state')
          .upsert({ user_id: userId!, pack_id: data.id, active: true })
        if (state.error)
          throw new Error(
            'Collection created. Activate it on the collections page when you reconnect.',
          )
        setNewName('')
        setCreating(false)
        navigate(`/packs/${data.id}`)
      }
    } catch (e) {
      void load().then(() => setError(errorMessage(e)))
    } finally {
      setBusy(false)
    }
  }

  const shared = packs.filter((p) => !p.owner_id)
  const personal = packs.filter((p) => p.owner_id)
  const sharedLevels = [...new Set(shared.map((p) => p.level))].sort()

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-100">Your collections</h1>
          <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">
            Home
          </Link>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Keep the words that matter close. Active collections feed your daily
          review queue.
        </p>

        {error && <ErrorNotice message={error} retry={load} />}
        {loading ? (
          <p className="mt-8 text-slate-400">Loading packs...</p>
        ) : (
          <>
            {sharedLevels.map((level) => {
              const mastery = tiers.get(level)
              return (
                <div key={level} className="mt-6">
                  <div className="flex items-baseline justify-between">
                    <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                      Tier {level}
                    </p>
                    {mastery && mastery.total > 0 && (
                      <p className="text-xs text-slate-500">
                        {mastery.mastered}/{mastery.total} mastered
                      </p>
                    )}
                  </div>
                  <div className="mt-2 space-y-3">
                    {shared
                      .filter((p) => p.level === level)
                      .map((pack) => (
                        <PackCard
                          key={pack.id}
                          pack={pack}
                          busy={busy}
                          isActive={active.has(pack.id)}
                          onToggle={() => void toggle(pack.id)}
                          onOpen={() => navigate(`/packs/${pack.id}`)}
                        />
                      ))}
                  </div>
                </div>
              )
            })}

            <div className="mt-6">
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                My packs
              </p>
              <div className="mt-2 space-y-3">
                {personal.map((pack) => (
                  <PackCard
                    key={pack.id}
                    pack={pack}
                    busy={busy}
                    isActive={active.has(pack.id)}
                    onToggle={() => void toggle(pack.id)}
                    onOpen={() => navigate(`/packs/${pack.id}`)}
                  />
                ))}
                {personal.length === 0 && !creating && (
                  <p className="text-sm text-slate-500">
                    No personal packs yet. Make one for words only you need.
                  </p>
                )}
              </div>

              {creating ? (
                <form
                  onSubmit={createPack}
                  className="mt-3 rounded-2xl border border-slate-800 bg-slate-900 p-4"
                >
                  <input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    aria-label="Collection name"
                    placeholder="Collection name"
                    autoFocus
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
                  />
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewPersonal(true)}
                      className={`rounded-xl border px-3 py-2 text-sm font-semibold ${newPersonal ? 'border-amber-400 text-amber-300' : 'border-slate-700 text-slate-400'}`}
                    >
                      Personal
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewPersonal(false)}
                      className={`rounded-xl border px-3 py-2 text-sm font-semibold ${!newPersonal ? 'border-amber-400 text-amber-300' : 'border-slate-700 text-slate-400'}`}
                    >
                      Shared
                    </button>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="submit"
                      disabled={busy || !newName.trim()}
                      className="flex-1 rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-40"
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreating(false)}
                      className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  onClick={() => setCreating(true)}
                  className="mt-3 w-full rounded-2xl border border-dashed border-slate-700 py-3 text-sm font-semibold text-slate-400 transition hover:border-slate-500 hover:text-slate-200"
                >
                  + New pack
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function PackCard({
  pack,
  isActive,
  onToggle,
  onOpen,
  busy,
}: {
  busy: boolean
  pack: PackRow
  isActive: boolean
  onToggle: () => void
  onOpen: () => void
}) {
  const wordCount = pack.words[0]?.count ?? 0
  return (
    <div
      className={`flex w-full cursor-pointer items-center justify-between rounded-2xl border p-4 text-left transition active:scale-[0.98] ${
        isActive
          ? 'border-amber-400/50 bg-amber-400/5'
          : 'border-slate-800 bg-slate-900'
      }`}
    >
      <button
        onClick={onOpen}
        className="flex-1 text-left"
        aria-label={`Open ${pack.name}`}
      >
        <p className="font-semibold text-slate-200">{pack.name}</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {wordCount} words{pack.owner_id ? ' · personal' : ''}
        </p>
      </button>
      <button
        disabled={busy}
        aria-pressed={isActive}
        aria-label={`${isActive ? 'Deactivate' : 'Activate'} ${pack.name}`}
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
        className={`rounded-full px-3 py-1 text-xs font-semibold ${
          isActive
            ? 'bg-amber-400 text-slate-950'
            : 'bg-slate-800 text-slate-400'
        }`}
      >
        {isActive ? 'Active' : 'Off'}
      </button>
    </div>
  )
}
