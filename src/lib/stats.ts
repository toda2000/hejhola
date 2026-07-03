import { supabase } from './supabase'
import type { Pack } from './types'

// A word counts as mastered once its review interval reaches three weeks.
export const MASTERED_INTERVAL_DAYS = 21
// Share of previous-level words that must be mastered to unlock the next level.
export const UNLOCK_THRESHOLD = 0.7

export interface UserStats {
  totalXp: number
  level: number
  xpIntoLevel: number
  xpForNextLevel: number
  todayXp: number
  dailyGoal: number
  streak: number
}

export function levelForXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1
}

export function xpForLevel(level: number): number {
  return (level - 1) * (level - 1) * 100
}

export async function fetchUserStats(userId: string, dailyGoal: number): Promise<UserStats> {
  const since = new Date()
  since.setDate(since.getDate() - 366)
  const { data, error } = await supabase
    .from('game_sessions')
    .select('xp, played_at')
    .eq('user_id', userId)
    .gte('played_at', since.toISOString())
  if (error) throw error

  const sessions = data ?? []
  const totalXp = sessions.reduce((sum, s) => sum + s.xp, 0)
  const level = levelForXp(totalXp)

  const xpByDay = new Map<string, number>()
  for (const s of sessions) {
    const key = localDateKey(new Date(s.played_at))
    xpByDay.set(key, (xpByDay.get(key) ?? 0) + s.xp)
  }

  const today = new Date()
  const todayXp = xpByDay.get(localDateKey(today)) ?? 0

  // Streak: consecutive days hitting the goal, ending today or yesterday.
  // One missed day is forgiven ("streak freeze") once the run behind it
  // is at least 7 days.
  let streak = 0
  let freezeUsed = false
  const cursor = new Date(today)
  if (todayXp >= dailyGoal) streak = 1
  cursor.setDate(cursor.getDate() - 1)
  for (let i = 0; i < 366; i++) {
    const dayXp = xpByDay.get(localDateKey(cursor)) ?? 0
    if (dayXp >= dailyGoal) {
      streak += 1
    } else if (!freezeUsed && streak >= 7) {
      freezeUsed = true
    } else {
      break
    }
    cursor.setDate(cursor.getDate() - 1)
  }

  return {
    totalXp,
    level,
    xpIntoLevel: totalXp - xpForLevel(level),
    xpForNextLevel: xpForLevel(level + 1) - xpForLevel(level),
    todayXp,
    dailyGoal,
    streak,
  }
}

export interface LevelProgress {
  level: number
  mastered: number
  total: number
  unlocked: boolean
}

// A shared pack of level N+1 unlocks when 70% of the words in the user's
// ACTIVE shared level-N packs are mastered. Level 1 and personal packs are
// always unlocked.
export async function fetchLevelProgress(userId: string, packs: Pack[]): Promise<Map<number, LevelProgress>> {
  const active = new Set(
    ((await supabase.from('user_pack_state').select('pack_id').eq('user_id', userId).eq('active', true)).data ?? [])
      .map((r) => r.pack_id),
  )
  const { data: srs } = await supabase
    .from('srs_state')
    .select('word_id, interval_days')
    .eq('user_id', userId)
    .gte('interval_days', MASTERED_INTERVAL_DAYS)
  const masteredWordIds = new Set((srs ?? []).map((r) => r.word_id))

  const levels = [...new Set(packs.filter((p) => !p.owner_id).map((p) => p.level))].sort()
  const result = new Map<number, LevelProgress>()

  for (const level of levels) {
    if (level === 1) {
      result.set(level, { level, mastered: 0, total: 0, unlocked: true })
      continue
    }
    const prevPackIds = packs
      .filter((p) => !p.owner_id && p.level === level - 1 && active.has(p.id))
      .map((p) => p.id)
    if (prevPackIds.length === 0) {
      result.set(level, { level, mastered: 0, total: 0, unlocked: false })
      continue
    }
    const { data: words } = await supabase.from('words').select('id').in('pack_id', prevPackIds)
    const total = (words ?? []).length
    const mastered = (words ?? []).filter((w) => masteredWordIds.has(w.id)).length
    result.set(level, {
      level,
      mastered,
      total,
      unlocked: total > 0 && mastered / total >= UNLOCK_THRESHOLD,
    })
  }
  return result
}

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}
