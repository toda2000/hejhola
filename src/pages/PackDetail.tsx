import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isDemo, supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { fetchStarredIds, setStarred } from '../lib/focus'
import { outbox, flushPractice } from '../lib/writes'
import { errorMessage, fetchAll } from '../lib/data'
import { ErrorNotice, Loading } from '../components/UI'
import AiAllowance from '../components/AiAllowance'
import { MAX_SUGGESTIONS, applyTranslations, parseImport, untranslated } from '../lib/word-import'
import { requestTranslations } from '../lib/word-import-api'
import type { Language, Pack, Word } from '../lib/types'

export default function PackDetail() {
  const { id } = useParams(),
    { session, profile } = useAuth(),
    navigate = useNavigate()
  const userId = session?.user.id
  const [pack, setPack] = useState<Pack | null>(null),
    [words, setWords] = useState<Word[]>([])
  const [stars, setStars] = useState<Set<string>>(new Set()),
    [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null),
    [busy, setBusy] = useState(false)
  const [sv, setSv] = useState(''),
    [es, setEs] = useState(''),
    [importText, setImportText] = useState('')
  const [importing, setImporting] = useState(false),
    [notice, setNotice] = useState<string | null>(null)
  const [editing, setEditing] = useState<Word | null>(null)
  // Words pasted without a translation are usually in the language being learnt.
  const [listLanguage, setListLanguage] = useState<Language | null>(null),
    [suggesting, setSuggesting] = useState(false),
    [suggestNotice, setSuggestNotice] = useState<{ text: string; failed: boolean } | null>(null)
  const pastedIn = listLanguage ?? profile?.target_language ?? 'sv'
  const waiting = untranslated(importText)
  async function suggest() {
    const batch = waiting.slice(0, MAX_SUGGESTIONS)
    if (!batch.length || suggesting || isDemo) return
    setSuggesting(true)
    setSuggestNotice(null)
    try {
      const translations = await requestTranslations(pastedIn, batch)
      const found = new Map(batch.map((word, index) => [word, translations[index] ?? '']))
      const filled = [...found.values()].filter(Boolean).length
      // The list may have been edited while the request was running.
      setImportText((current) => applyTranslations(current, pastedIn, found))
      setSuggestNotice({
        failed: false,
        text:
          `${filled} ${filled === 1 ? 'suggestion' : 'suggestions'} added to your list. Read each one and correct anything that is off, then choose Import words.` +
          (filled < batch.length ? ` ${batch.length - filled} had no confident translation; type those yourself.` : ''),
      })
    } catch (e) {
      setSuggestNotice({
        failed: true,
        text: e instanceof Error && e.message ? e.message : 'Suggestions are unavailable right now. You can still type the translations yourself.',
      })
    } finally {
      setSuggesting(false)
    }
  }
  const load = useCallback(async () => {
    if (!id || !userId) return
    setLoading(true)
    setError(null)
    try {
      const [p, w, s] = await Promise.all([
        supabase.from('packs').select('*').eq('id', id).maybeSingle(),
        fetchAll<Word>((from, to) =>
          supabase
            .from('words')
            .select('*')
            .eq('pack_id', id)
            .order('created_at')
            .order('id')
            .range(from, to),
        ),
        fetchStarredIds(userId),
      ])
      if (p.error) throw p.error
      setPack(p.data as Pack | null)
      setWords(w)
      setStars(s)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [id, userId])
  useEffect(() => {
    void load()
  }, [load])
  async function mutation(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
    } catch (e) {
      setError(
        errorMessage(
          e,
          'This change could not be saved. Reconnect and try again.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }
  async function add(e: FormEvent) {
    e.preventDefault()
    if (!id || !sv.trim() || !es.trim()) return
    await mutation(async () => {
      const result = await supabase
        .from('words')
        .insert({ pack_id: id, sv: sv.trim(), es: es.trim() })
      if (result.error)
        throw result.error.code === '23505'
          ? new Error('This pair is already in your collection.')
          : result.error
      setSv('')
      setEs('')
      await load()
      setNotice('Word added.')
    })
  }
  async function saveEdit(e: FormEvent) {
    e.preventDefault()
    if (!editing || !editing.sv.trim() || !editing.es.trim()) return
    await mutation(async () => {
      const result = await supabase
        .from('words')
        .update({
          sv: editing.sv.trim(),
          es: editing.es.trim(),
          sv_answers: editing.sv === words.find(w => w.id === editing.id)?.sv ? editing.sv_answers : null,
          es_answers: editing.es === words.find(w => w.id === editing.id)?.es ? editing.es_answers : null,
          learning_note: editing.sv === words.find(w => w.id === editing.id)?.sv && editing.es === words.find(w => w.id === editing.id)?.es ? editing.learning_note : null,
          sv_example: editing.sv_example?.trim() || null,
          es_example: editing.es_example?.trim() || null,
          sv_article: editing.sv_article,
        })
        .eq('id', editing.id)
        .select('id')
        .single()
      if (result.error) throw result.error
      setEditing(null)
      await load()
      setNotice('Word updated. Your review history is preserved.')
    })
  }
  async function remove(word: Word) {
    if (
      !confirm(
        `Remove “${word.sv} / ${word.es}”? This also removes its review history.`,
      )
    )
      return
    await mutation(async () => {
      await flushPractice()
      if (
        userId &&
        outbox
          .pending(userId)
          .some(
            (event) =>
              event.kind !== 'session' &&
              (event.payload.log as Record<string, unknown>)?.word_id ===
                word.id,
          )
      )
        throw new Error('Sync your queued practice before removing this word.')
      const result = await supabase
        .from('words')
        .delete()
        .eq('id', word.id)
        .select('id')
      if (result.error) throw result.error
      if (!result.data?.length)
        throw new Error(
          'This word could not be removed. You may not have permission.',
        )
      setWords((rows) => rows.filter((w) => w.id !== word.id))
      setNotice('Word removed.')
    })
  }
  async function star(wordId: string) {
    if (!userId) return
    await mutation(async () => {
      const on = !stars.has(wordId)
      await setStarred(userId, wordId, on)
      setStars((old) => {
        const next = new Set(old)
        if (on) next.add(wordId)
        else next.delete(wordId)
        return next
      })
    })
  }
  async function runImport() {
    if (!id) return
    await mutation(async () => {
      const seen = new Set(words.map((w) => `${w.sv}\u0000${w.es}`)),
        rows: { pack_id: string; sv: string; es: string }[] = []
      let duplicates = 0,
        skipped = 0,
        untranslatedLines = 0
      for (const line of parseImport(importText)) {
        if (line.kind !== 'pair') {
          skipped++
          if (line.kind === 'single') untranslatedLines++
          continue
        }
        const { sv, es } = line,
          key = `${sv}\u0000${es}`
        if (seen.has(key)) {
          duplicates++
          continue
        }
        seen.add(key)
        rows.push({ pack_id: id, sv, es })
      }
      let added = 0
      if (rows.length) {
        const result = await supabase
          .from('words')
          .upsert(rows, { onConflict: 'pack_id,sv,es', ignoreDuplicates: true })
          .select('id')
        if (result.error) throw result.error
        added = result.data?.length ?? 0
      }
      await load()
      setImportText('')
      setSuggestNotice(null)
      setNotice(
        `${added} added · ${duplicates + rows.length - added} duplicates · ${skipped} invalid lines.` +
          (untranslatedLines
            ? ` ${untranslatedLines} of those had no translation and were left out.`
            : ''),
      )
    })
  }
  if (loading) return <Loading text="Opening your collection." />
  if (!pack)
    return (
      <ErrorNotice
        message={
          error ??
          'This collection does not exist, or you do not have access to it.'
        }
        retry={load}
      />
    )
  const owner = pack.owner_id === userId
  return (
    <div className="narrow-page collection-page">
      <div className="page-intro">
        <Link to="/packs" className="text-link">
          ← All collections
        </Link>
        <h1>{pack.name}</h1>
        <p>
          {words.length} words ·{' '}
          {owner ? 'Your personal collection' : 'Shared collection'} · Star a
          word to practise it in Focus.
        </p>
      </div>
      {error && <ErrorNotice message={error} />}
      {notice && (
        <p className="save-notice" role="status">
          {notice}
        </p>
      )}
      <form onSubmit={add} className="settings-panel">
        <h2>Add to the collection</h2>
        <div className="word-edit-row">
          <label>
            Swedish
            <input
              aria-label="Swedish word"
              value={sv}
              onChange={(e) => setSv(e.target.value)}
              autoCapitalize="none"
              required
            />
          </label>
          <label>
            Spanish
            <input
              aria-label="Spanish word"
              value={es}
              onChange={(e) => setEs(e.target.value)}
              autoCapitalize="none"
              required
            />
          </label>
        </div>
        <button
          className="button primary"
          disabled={busy || !sv.trim() || !es.trim()}
        >
          {busy ? 'Saving…' : 'Add word'}
        </button>
        <button
          type="button"
          className="text-link"
          onClick={() => setImporting(!importing)}
          aria-expanded={importing}
        >
          Import a list
        </button>
      </form>
      {importing && (
        <div className="settings-panel">
          <h2>A few words at once</h2>
          <p>
            One Swedish - Spanish pair per line. Tabs and semicolons also work.
            Existing pairs are skipped. Paste words without a translation, one
            per line, to get suggestions first.
          </p>
          <label htmlFor="import-list">Your word list</label>
          <textarea
            id="import-list"
            rows={5}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder={'hund - el perro\nkatt - el gato'}
          />
          {waiting.length > 0 && (
            <div className="import-suggest">
              <p>
                {waiting.length === 1
                  ? '1 word has no translation yet.'
                  : `${waiting.length} words have no translation yet.`}
              </p>
              <label htmlFor="import-language">Those words are in</label>
              <select
                id="import-language"
                value={pastedIn}
                onChange={(e) => setListLanguage(e.target.value as Language)}
                disabled={suggesting}
              >
                <option value="sv">Swedish</option>
                <option value="es">Spanish</option>
              </select>
              <button
                type="button"
                className="button secondary"
                onClick={() => void suggest()}
                disabled={busy || suggesting || isDemo}
              >
                {suggesting ? 'Looking up translations…' : 'Suggest translations'}
              </button>
              <p>
                {isDemo
                  ? 'Suggestions use paid AI and are switched off in the demo.'
                  : 'Suggestions come from AI and use the shared allowance. They are written into your list so you can correct them before anything is saved.' +
                    (waiting.length > MAX_SUGGESTIONS
                      ? ` ${MAX_SUGGESTIONS} words at a time; choose the button again for the rest.`
                      : '')}
              </p>
              <AiAllowance refresh={String(suggesting)} />
            </div>
          )}
          {suggestNotice && (
            <p className={suggestNotice.failed ? 'voice-notice' : 'save-notice'} role={suggestNotice.failed ? 'alert' : 'status'}>
              {suggestNotice.text}
            </p>
          )}
          <button
            className="button primary"
            onClick={() => void runImport()}
            disabled={busy || !importText.trim()}
          >
            Import words
          </button>
        </div>
      )}
      <div className="word-list">
        {words.map((w) =>
          editing?.id === w.id ? (
            <form
              key={w.id}
              onSubmit={saveEdit}
              className="settings-panel word-editor"
            >
              <h2>Edit word</h2>
              <div className="word-edit-row">
                {(['sv', 'es'] as const).map((lang) => (
                  <label key={lang}>
                    {lang === 'sv' ? 'Swedish' : 'Spanish'}
                    <input
                      value={editing[lang]}
                      onChange={(e) =>
                        setEditing({ ...editing, [lang]: e.target.value })
                      }
                      required
                    />
                  </label>
                ))}
              </div>
              <div className="word-edit-row">
                {(['sv_example', 'es_example'] as const).map((field) => (
                  <label key={field}>
                    {field === 'sv_example'
                      ? 'Swedish example'
                      : 'Spanish example'}
                    <input
                      value={editing[field] ?? ''}
                      onChange={(e) =>
                        setEditing({ ...editing, [field]: e.target.value })
                      }
                    />
                  </label>
                ))}
              </div>
              <label>
                Swedish article
                <select
                  value={editing.sv_article ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      sv_article: (e.target.value ||
                        null) as Word['sv_article'],
                    })
                  }
                >
                  <option value="">Not applicable</option>
                  <option value="en">en</option>
                  <option value="ett">ett</option>
                </select>
              </label>
              <button className="button primary" disabled={busy}>
                Save word
              </button>
              <button
                type="button"
                className="text-link"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="word-list-row" key={w.id}>
              <div>
                <strong lang="sv">{w.sv}</strong>
                <span lang="es">{w.es}</span>
                {w.sv_example && <small lang="sv">{w.sv_example}</small>}
                {w.es_example && <small lang="es">{w.es_example}</small>}
                {w.learning_note && <small>{w.learning_note}</small>}
              </div>
              <div className="word-actions">
                <button
                  onClick={() => void star(w.id)}
                  disabled={busy}
                  className={stars.has(w.id) ? 'starred' : ''}
                  aria-label={`${stars.has(w.id) ? 'Unstar' : 'Star'} ${w.sv}`}
                  aria-pressed={stars.has(w.id)}
                >
                  ☆
                </button>
                <button onClick={() => setEditing({ ...w })} disabled={busy}>
                  Edit
                </button>
                <button onClick={() => void remove(w)} disabled={busy}>
                  Remove
                </button>
              </div>
            </div>
          ),
        )}
        {!words.length && (
          <p className="empty-collection">
            A blank page. Add your first word above.
          </p>
        )}
      </div>
      {owner && (
        <div className="collection-owner">
          <button
            className="text-link"
            disabled={busy}
            onClick={() => {
              if (confirm('Share this collection with your learning partner?'))
                void mutation(async () => {
                  const r = await supabase
                    .from('packs')
                    .update({ owner_id: null })
                    .eq('id', pack.id)
                    .select('id')
                    .single()
                  if (r.error) throw r.error
                  await load()
                })
            }}
          >
            Share with your partner
          </button>
          <button
            className="text-link"
            disabled={busy}
            onClick={() => {
              if (confirm(`Delete “${pack.name}” and all its words?`))
                void mutation(async () => {
                  const r = await supabase
                    .from('packs')
                    .delete()
                    .eq('id', pack.id)
                    .select('id')
                  if (r.error) throw r.error
                  if (!r.data?.length)
                    throw new Error('The collection could not be deleted.')
                  navigate('/packs')
                })
            }}
          >
            Delete collection
          </button>
        </div>
      )}
    </div>
  )
}
