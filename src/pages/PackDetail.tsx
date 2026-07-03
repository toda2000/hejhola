import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import type { Pack, Word } from '../lib/types'

export default function PackDetail() {
  const { id } = useParams()
  const { session } = useAuth()
  const navigate = useNavigate()
  const [pack, setPack] = useState<Pack | null>(null)
  const [words, setWords] = useState<Word[]>([])
  const [sv, setSv] = useState('')
  const [es, setEs] = useState('')
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!id) return
    const [packRes, wordsRes] = await Promise.all([
      supabase.from('packs').select('*').eq('id', id).single(),
      supabase.from('words').select('*').eq('pack_id', id).order('created_at'),
    ])
    setPack((packRes.data as Pack) ?? null)
    setWords((wordsRes.data as Word[]) ?? [])
  }, [id])

  useEffect(() => {
    void load()
  }, [load])

  async function addWord(e: FormEvent) {
    e.preventDefault()
    if (!id || !sv.trim() || !es.trim()) return
    setError(null)
    const { error: insertError } = await supabase
      .from('words')
      .insert({ pack_id: id, sv: sv.trim(), es: es.trim() })
    if (insertError) {
      setError(insertError.code === '23505' ? 'That word pair is already in this pack.' : insertError.message)
      return
    }
    setSv('')
    setEs('')
    await load()
  }

  async function deleteWord(wordId: string) {
    await supabase.from('words').delete().eq('id', wordId)
    setWords((w) => w.filter((x) => x.id !== wordId))
  }

  async function promote() {
    if (!pack) return
    await supabase.from('packs').update({ owner_id: null }).eq('id', pack.id)
    await load()
  }

  async function deletePack() {
    if (!pack || !confirm(`Delete "${pack.name}" and its ${words.length} words?`)) return
    await supabase.from('packs').delete().eq('id', pack.id)
    navigate('/packs')
  }

  if (!pack) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950">
        <p className="text-slate-500">Loading...</p>
      </div>
    )
  }

  const isOwner = session && pack.owner_id === session.user.id

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <Link to="/packs" className="text-sm text-slate-400 hover:text-slate-200">Back</Link>
          {isOwner && (
            <div className="flex gap-3 text-sm">
              <button onClick={() => void promote()} className="text-amber-400 hover:text-amber-300">
                Make shared
              </button>
              <button onClick={() => void deletePack()} className="text-rose-400 hover:text-rose-300">
                Delete
              </button>
            </div>
          )}
        </div>

        <h1 className="mt-4 text-xl font-bold text-slate-100">{pack.name}</h1>
        <p className="mt-1 text-sm text-slate-400">
          {words.length} words · {pack.owner_id ? 'personal' : 'shared'}
        </p>

        <form onSubmit={addWord} className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm font-semibold text-slate-300">Add a word</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <input
              value={sv}
              onChange={(e) => setSv(e.target.value)}
              placeholder="Swedish"
              autoCapitalize="none"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
            />
            <input
              value={es}
              onChange={(e) => setEs(e.target.value)}
              placeholder="Spanish"
              autoCapitalize="none"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
            />
          </div>
          {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={!sv.trim() || !es.trim()}
            className="mt-3 w-full rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-40"
          >
            Add
          </button>
        </form>

        <div className="mt-6 space-y-2">
          {words.map((word) => (
            <div
              key={word.id}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900 px-4 py-3"
            >
              <div>
                <p className="text-slate-200">
                  {word.sv} <span className="text-slate-500">·</span>{' '}
                  <span className="text-slate-300">{word.es}</span>
                </p>
              </div>
              <button
                onClick={() => void deleteWord(word.id)}
                className="ml-3 text-xs text-slate-600 hover:text-rose-400"
              >
                Remove
              </button>
            </div>
          ))}
          {words.length === 0 && <p className="text-sm text-slate-500">No words yet. Add the first one above.</p>}
        </div>
      </div>
    </div>
  )
}
