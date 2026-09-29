import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import type { Language } from '../lib/types'
import { LANGUAGE_NAMES } from '../lib/types'

export default function Onboarding() {
  const { session, profile, refreshProfile } = useAuth()
  const [name, setName] = useState(profile?.display_name ?? '')
  const [target, setTarget] = useState<Language | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    if (busy || !session || !target || !name.trim()) return
    setBusy(true)
    setError(null)
    try {
      // Activate all shared Level 1 packs so the queue has content on day one.
      const { data: packs, error: packsError } = await supabase
        .from('packs')
        .select('id')
        .is('owner_id', null)
        .eq('level', 1)
      if (packsError) throw packsError
      if (packs && packs.length > 0) {
        const rows = packs.map((p) => ({ user_id: session.user.id, pack_id: p.id, active: true }))
        const { error: stateError } = await supabase.from('user_pack_state').upsert(rows)
        if (stateError) throw stateError
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .update({ display_name: name.trim(), target_language: target })
        .eq('id', session.user.id)
      if (profileError) throw profileError

      await refreshProfile()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-slate-950 px-6">
      <div className="mx-auto w-full max-w-sm">
        <h1 className="text-2xl font-bold text-slate-100">Welcome to HejHola</h1>
        <p className="mt-1 text-sm text-slate-400">Two quick things before you start.</p>

        <label htmlFor="onboarding-name" className="mt-8 block text-sm font-medium text-slate-300">Your name</label>
        <input
          id="onboarding-name" value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
        />

        <p className="mt-6 text-sm font-medium text-slate-300">I am learning</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {(['sv', 'es'] as Language[]).map((lang) => (
            <button
              key={lang}
              onClick={() => setTarget(lang)}
              className={`rounded-xl border px-4 py-4 text-lg font-semibold transition active:scale-95 ${
                target === lang
                  ? 'border-amber-400 bg-amber-400/10 text-amber-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              {LANGUAGE_NAMES[lang]}
            </button>
          ))}
        </div>

        {error && <p className="mt-4 text-sm text-rose-400">{error}</p>}

        <button
          onClick={handleSave}
          disabled={busy || !target || !name.trim()}
          className="mt-8 w-full rounded-xl bg-amber-400 py-3 font-semibold text-slate-950 transition active:scale-95 disabled:opacity-40"
        >
          {busy ? 'Saving...' : 'Start learning'}
        </button>
      </div>
    </div>
  )
}
