import { pendingSrs } from './writes'
import { supabase } from './supabase'
import type { SrsState, Word } from './types'

export interface QueueItem {
  word: Word
  srs: SrsState | null
}

export interface Queue {
  items: QueueItem[]
  dueCount: number
  newCount: number
  // Every word in the user's active packs; games use it for distractors.
  pool: Word[]
}

const DEFAULT_NEW_PER_DAY = 10

// Due reviews first, then new words capped per day. All games draw from here.
export async function buildQueue(userId: string, newLimit: number = DEFAULT_NEW_PER_DAY): Promise<Queue> {
  const { data: packState, error: packError } = await supabase
    .from('user_pack_state')
    .select('pack_id')
    .eq('user_id', userId)
    .eq('active', true)
  if (packError) throw packError

  const packIds = (packState ?? []).map((p) => p.pack_id)
  if (packIds.length === 0) return { items: [], dueCount: 0, newCount: 0, pool: [] }

  const { data: words, error: wordsError } = await supabase
    .from('words')
    .select('*')
    .in('pack_id', packIds)
  if (wordsError) throw wordsError

  const { data: srsRows, error: srsError } = await supabase
    .from('srs_state')
    .select('*')
    .eq('user_id', userId)
  if (srsError) throw srsError

  const pending = pendingSrs(userId)
  const srsByWord = new Map([...(srsRows ?? []), ...pending].map((s) => [s.word_id, s as SrsState]))
  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const { count: introducedToday, error: countError } = await supabase
    .from('srs_state')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', startOfDay.toISOString())
  if (countError) throw countError

  const due: QueueItem[] = []
  const fresh: QueueItem[] = []
  for (const word of (words ?? []) as Word[]) {
    const srs = srsByWord.get(word.id) ?? null
    if (srs === null) {
      fresh.push({ word, srs })
    } else if (new Date(srs.due_at) <= now) {
      due.push({ word, srs })
    }
  }

  const pendingNew = new Set(pending.filter((row) => !(srsRows ?? []).some((saved) => saved.word_id === row.word_id)).map((row) => row.word_id)).size
  const newBudget = Math.max(0, newLimit - (introducedToday ?? 0) - pendingNew)
  const newItems = shuffle(fresh).slice(0, newBudget)
  const items = [...shuffle(due), ...newItems]
  return { items, dueCount: due.length, newCount: newItems.length, pool: (words ?? []) as Word[] }
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
