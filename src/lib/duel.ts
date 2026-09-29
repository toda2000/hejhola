import { supabase } from './supabase'
import { shuffleArr } from './game'
import type { Word } from './types'

export const DUEL_WORD_COUNT = 20
// Word list slices per segment: 0-6 choice, 7-13 type, 14-19 scramble.
export const DUEL_SEGMENTS = [
  { game: 'choice', from: 0, to: 7, label: 'Multiple choice' },
  { game: 'type', from: 7, to: 14, label: 'Type it' },
  { game: 'scramble', from: 14, to: 20, label: 'Scramble' },
] as const

export type DuelGame = (typeof DUEL_SEGMENTS)[number]['game']

export interface Duel {
  id: number
  week: string
  word_ids: string[]
}

export interface DuelResult {
  duel_id: number
  user_id: string
  game_type: DuelGame
  score: number
}

// One duel per day (was weekly; changed 2026-07-03 for more practice).
// The `week` column now stores a local date key like 2026-07-03.
function dayKey(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Fetch today's duel, creating it (and freezing the word list) if this
// player is first in. unique(week) makes the create race safe.
export async function getOrCreateDuel(): Promise<Duel> {
  const week = dayKey()
  const existing = await supabase.from('duels').select('*').eq('week', week).maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data) return existing.data as Duel

  // Draw 20 words from shared packs. Scramble segment needs single words,
  // so put space-free words there; the draw guarantees it below.
  const { data: packs, error: packsError } = await supabase.from('packs').select('id').is('owner_id', null)
  if (packsError) throw packsError
  const packIds = (packs ?? []).map((p) => p.id)
  const { data: words, error: wordsError } = await supabase
    .from('words')
    .select('id, sv, es')
    .in('pack_id', packIds)
  if (wordsError) throw wordsError

  const all = shuffleArr((words ?? []) as Pick<Word, 'id' | 'sv' | 'es'>[])
  const singles = all.filter((w) => !w.sv.includes(' ') && !w.es.includes(' ') && w.sv.length <= 12)
  const scrambleWords = singles.slice(0, 6)
  const scrambleIds = new Set(scrambleWords.map((w) => w.id))
  const rest = all.filter((w) => !scrambleIds.has(w.id)).slice(0, 14)
  const wordIds = [...rest.map((w) => w.id), ...scrambleWords.map((w) => w.id)]
  if (wordIds.length < DUEL_WORD_COUNT) throw new Error('Not enough shared words for a duel')

  const { error: insertError } = await supabase.from('duels').insert({ week, word_ids: wordIds })
  if (insertError && insertError.code !== '23505') throw insertError

  const created = await supabase.from('duels').select('*').eq('week', week).single()
  if (created.error) throw created.error
  return created.data as Duel
}

export async function fetchDuelWords(duel: Duel): Promise<Word[]> {
  const { data, error } = await supabase.from('words').select('*').in('id', duel.word_ids)
  if (error) throw error
  const byId = new Map((data as Word[]).map((w) => [w.id, w]))
  return duel.word_ids.map((id) => byId.get(id)).filter(Boolean) as Word[]
}

export async function fetchDuelResults(duelId: number): Promise<DuelResult[]> {
  const { data, error } = await supabase.from('duel_results').select('*').eq('duel_id', duelId)
  if (error) throw error
  return (data as DuelResult[]) ?? []
}

export async function submitDuelResult(duelId: number, userId: string, game: DuelGame, score: number): Promise<void> {
  const { error } = await supabase
    .from('duel_results')
    .insert({ duel_id: duelId, user_id: userId, game_type: game, score })
  // 23505 = segment already played; keep the first score.
  if (error && error.code !== '23505') throw error
}

// History: all duels with both players' totals.
export interface DuelHistoryEntry {
  week: string
  totals: Map<string, number>
  complete: boolean
}

export async function fetchDuelHistory(): Promise<DuelHistoryEntry[]> {
  const [duelsRes, resultsRes] = await Promise.all([
    supabase.from('duels').select('id, week').order('week', { ascending: false }),
    supabase.from('duel_results').select('*'),
  ])
  if (duelsRes.error) throw duelsRes.error
  if (resultsRes.error) throw resultsRes.error
  const results = (resultsRes.data as DuelResult[]) ?? []
  return ((duelsRes.data ?? []) as { id: number; week: string }[]).map((duel) => {
    const rows = results.filter((r) => r.duel_id === duel.id)
    const totals = new Map<string, number>()
    for (const r of rows) totals.set(r.user_id, (totals.get(r.user_id) ?? 0) + r.score)
    const userCount = new Set(rows.map((r) => r.user_id)).size
    const complete = userCount === 2 && rows.length === userCount * DUEL_SEGMENTS.length
    return { week: duel.week, totals, complete }
  })
}
