import { supabase } from './supabase'
import type { SrsState, Word } from './types'

export interface FocusWord {
  word: Word
  srs: SrsState | null
  lapses: number
}

// The user's most-failed words, worst first. Lapses live on srs_state.
export async function fetchTrickyWords(userId: string, limit = 10): Promise<FocusWord[]> {
  const { data, error } = await supabase
    .from('srs_state')
    .select('*, words(*)')
    .eq('user_id', userId)
    .gt('lapses', 0)
    .order('lapses', { ascending: false })
    .limit(limit)
  if (error) throw error
  return ((data ?? []) as (SrsState & { words: Word })[])
    .filter((row) => row.words)
    .map((row) => ({ word: row.words, srs: row, lapses: row.lapses }))
}

export async function fetchStarredWords(userId: string): Promise<FocusWord[]> {
  const [starsRes, srsRes] = await Promise.all([
    supabase.from('starred_words').select('word_id, words(*)').eq('user_id', userId),
    supabase.from('srs_state').select('*').eq('user_id', userId),
  ])
  if (starsRes.error) throw starsRes.error
  if (srsRes.error) throw srsRes.error
  const srsByWord = new Map(((srsRes.data ?? []) as SrsState[]).map((s) => [s.word_id, s]))
  return ((starsRes.data ?? []) as unknown as { word_id: string; words: Word }[])
    .filter((row) => row.words)
    .map((row) => ({
      word: row.words,
      srs: srsByWord.get(row.word_id) ?? null,
      lapses: srsByWord.get(row.word_id)?.lapses ?? 0,
    }))
}

export async function fetchStarredIds(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase.from('starred_words').select('word_id').eq('user_id', userId)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.word_id))
}

export async function setStarred(userId: string, wordId: string, on: boolean): Promise<void> {
  if (on) {
    const { error } = await supabase.from('starred_words').upsert({ user_id: userId, word_id: wordId })
    if (error) throw error
  } else {
    const { error } = await supabase.from('starred_words').delete().eq('user_id', userId).eq('word_id', wordId)
    if (error) throw error
  }
}
