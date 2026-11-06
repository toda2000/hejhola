import { supabase } from './supabase'

export const languages = { sv: 'Swedish', es: 'Spanish', en: 'English', fr: 'French', de: 'German' }
export type Lang = keyof typeof languages
export type Pair = [Lang, Lang]
export type Caption = {
  id: string; original: string; translation: string; source?: Lang; final: boolean
  error?: string; firstMs?: number; translatedOriginal?: string; parent?: string
}
export const other = (pair: Pair, source: Lang) => pair[0] === source ? pair[1] : pair[0]

export async function interpreterRequest(args: Record<string, unknown>, signal?: AbortSignal) {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sign in to use Live Interpreter.')
  const result = await fetch('/.netlify/functions/interpreter', {
    method: 'POST', headers: { authorization: 'Bearer ' + data.session.access_token, 'content-type': 'application/json' },
    body: JSON.stringify(args), signal,
  })
  const body = await result.json().catch(() => ({}))
  if (!result.ok || !Object.keys(body).length) throw new Error(body.error || 'Interpreter unavailable. Check your connection and the Netlify function.')
  return body
}

// Coalesce transcript updates while a translation is in flight. Publish useful
// partials immediately, then replace them with the translation of the final text.
export function captionBook(pair: Pair, render: (rows: Caption[]) => void) {
  const rows: Caption[] = []
  const starts: number[] = []
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const busy = new Set<string>()
  const sent = new Map<string, string>()
  const since = new Map<string, number>()
  const abort = new AbortController()
  const split = new Map<string, Pick<Caption, 'original' | 'source' | 'translation'>[]>()
  const emit = () => {
    if (abort.signal.aborted) return
    render(rows.flatMap(r => {
      const parts = split.get(r.id)
      if (!parts || parts.length < 2) return [{ ...r }]
      return parts.map((part, i) => {
        const pending = r.original !== r.translatedOriginal
        const tail = pending && i === parts.length - 1 && r.original.startsWith(r.translatedOriginal || '') ? r.original.slice(r.translatedOriginal?.length) : ''
        return { ...r, ...part, parent: r.id, id: i === 0 ? r.id : r.id + '/' + i, original: part.original + tail,
          translatedOriginal: pending ? undefined : part.original }
      })
    }))
  }
  function row(id: string) {
    let item = rows.find(r => r.id === id)
    if (!item) {
      item = { id, original: '', translation: '', final: false }
      rows.push(item)
      since.set(id, starts.shift() ?? performance.now())
    }
    return item
  }
  async function translate(item: Caption) {
    timers.delete(item.id)
    const original = item.original
    if (!original.trim() || busy.has(item.id) || sent.get(item.id) === original || abort.signal.aborted) return
    busy.add(item.id)
    sent.set(item.id, original)
    const context = rows.slice(Math.max(0, rows.indexOf(item) - 3), rows.indexOf(item)).map(r => [r.original.slice(-700), r.translation.slice(-700)])
    try {
      const result = await interpreterRequest({ action: 'translate', pair, text: original, context }, abort.signal)
      if (!pair.includes(result.source) || !result.translation) throw new Error('Translation unavailable.')
      if (Array.isArray(result.segments)) split.set(item.id, result.segments)
      item.translation = result.segments?.map((s: {translation: string}) => s.translation).join(' ') || result.translation
      item.translatedOriginal = original
      item.source = result.source
      item.firstMs ??= Math.round(performance.now() - since.get(item.id)!)
      item.error = undefined
    } catch (error) {
      if (!abort.signal.aborted) item.error = error instanceof Error ? error.message : 'Translation failed.'
    } finally {
      busy.delete(item.id)
      emit()
      if (item.original !== original) schedule(item, item.final ? 0 : 150)
    }
  }
  function schedule(item: Caption, delay: number) {
    if (busy.has(item.id) || abort.signal.aborted) return
    if (timers.has(item.id)) {
      if (delay > 0) return
      clearTimeout(timers.get(item.id))
    }
    timers.set(item.id, setTimeout(() => void translate(item), delay))
  }
  return {
    started(at: number) { starts.push(at) },
    update(id: string, text: string, final: boolean) {
      const item = row(id)
      if (item.final) return
      item.original = final ? text : item.original + text
      item.final = final
      // A single partial can still be a word fragment in either language.
      // Translate isolated words on completion, and keep longer phrases live.
      if (final || /\S\s+\S/u.test(item.original.trim())) schedule(item, final ? 0 : 200)
      emit()
    },
    committed(id: string, previous?: string) {
      const item = row(id)
      const prior = rows.find(r => r.id === previous)
      if (prior && rows.indexOf(item) < rows.indexOf(prior)) {
        rows.splice(rows.indexOf(item), 1)
        rows.splice(rows.indexOf(prior) + 1, 0, item)
        emit()
      }
    },
    finish() {
      for (const item of rows) {
        item.final = true
        if (item.original.trim()) schedule(item, 0)
      }
      emit()
    },
    retry(id: string) { const item = row(id); sent.delete(id); schedule(item, 0) },
    close() { abort.abort(); for (const timer of timers.values()) clearTimeout(timer) },
  }
}

