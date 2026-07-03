import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { fetchStarredIds, setStarred } from '../lib/focus'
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
  const [stars, setStars] = useState<Set<string>>(new Set())
  const [importing, setImporting] = useState(false)
  const [importText, setImportText] = useState('')
  const [importResult, setImportResult] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!id || !session) return
    const [packRes, wordsRes, starIds] = await Promise.all([
      supabase.from('packs').select('*').eq('id', id).single(),
      supabase.from('words').select('*').eq('pack_id', id).order('created_at'),
      fetchStarredIds(session.user.id),
    ])
    setPack((packRes.data as Pack) ?? null)
    setWords((wordsRes.data as Word[]) ?? [])
    setStars(starIds)
  }, [id, session])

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

  async function toggleStar(wordId: string) {
    if (!session) return
    const on = !stars.has(wordId)
    const next = new Set(stars)
    if (on) next.add(wordId)
    else next.delete(wordId)
    setStars(next)
    await setStarred(session.user.id, wordId, on)
  }

  // Accepts "swedish - spanish", one pair per line. Also splits on tab,
  // semicolon, or comma.
  async function runImport() {
    if (!id) return
    const rows: { pack_id: string; sv: string; es: string }[] = []
    let skipped = 0
    for (const raw of importText.split('\n')) {
      const line = raw.trim()
      if (!line) continue
      const parts = line.split(/\t| - |;|,/)
      if (parts.length < 2 || !parts[0].trim() || !parts[1].trim()) {
        skipped++
        continue
      }
      rows.push({ pack_id: id, sv: parts[0].trim(), es: parts[1].trim() })
    }
    if (rows.length === 0) {
      setImportResult('Nothing to import. Use one "swedish - spanish" pair per line.')
      return
    }
    const { error: importError } = await supabase
      .from('words')
      .upsert(rows, { onConflict: 'pack_id,sv,es', ignoreDuplicates: true })
    if (importError) {
      setImportResult(importError.message)
      return
    }
    setImportResult(`Imported ${rows.length} words${skipped > 0 ? `, skipped ${skipped} lines` : ''}.`)
    setImportText('')
    await load()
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

        {importing ? (
          <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-sm font-semibold text-slate-300">Import a list</p>
            <p className="mt-1 text-xs text-slate-500">One pair per line: swedish - spanish</p>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={6}
              placeholder={'hund - el perro\nkatt - el gato'}
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-600 outline-none focus:border-amber-400"
            />
            {importResult && <p className="mt-2 text-sm text-slate-400">{importResult}</p>}
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => void runImport()}
                disabled={!importText.trim()}
                className="flex-1 rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-40"
              >
                Import
              </button>
              <button
                onClick={() => {
                  setImporting(false)
                  setImportResult(null)
                }}
                className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-300"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setImporting(true)}
            className="mt-3 w-full rounded-2xl border border-dashed border-slate-700 py-2.5 text-sm font-semibold text-slate-400 transition hover:border-slate-500 hover:text-slate-200"
          >
            Import a list
          </button>
        )}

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
              <div className="ml-3 flex items-center gap-3">
                <button
                  onClick={() => void toggleStar(word.id)}
                  aria-label={stars.has(word.id) ? 'Unstar word' : 'Star word'}
                  className="transition active:scale-90"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className={`h-5 w-5 ${stars.has(word.id) ? 'fill-amber-400' : 'fill-none stroke-slate-600'}`}
                    strokeWidth="1.8"
                  >
                    <path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8z" />
                  </svg>
                </button>
                <button
                  onClick={() => void deleteWord(word.id)}
                  className="text-xs text-slate-600 hover:text-rose-400"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {words.length === 0 && <p className="text-sm text-slate-500">No words yet. Add the first one above.</p>}
        </div>
      </div>
    </div>
  )
}
