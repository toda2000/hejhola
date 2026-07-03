import { supabase } from './supabase'
import type { Pack, Profile } from './types'

// A word counts as mastered once its review interval reaches a week,
// roughly 3 correct reviews. (Was 21 days; softened 2026-07-03 because
// tier unlocks took a month+ of play.)
export const MASTERED_INTERVAL_DAYS = 7
// Share of previous-level words that must be mastered to unlock the next level.
export const UNLOCK_THRESHOLD = 0.7

interface SessionRow {
  user_id?: string
  xp: number
  played_at: string
}

export interface UserStats {
  totalXp: number
  level: number
  xpIntoLevel: number
  xpForNextLevel: number
  todayXp: number
  weekXp: number
  dailyGoal: number
  streak: number
}

export function levelForXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1
}

export function xpForLevel(level: number): number {
  return (level - 1) * (level - 1) * 100
}

// Streak: consecutive days hitting the goal, ending today or yesterday.
// One missed day is forgiven ("streak freeze") once the run behind it is
// at least 7 days.
export function computeStats(sessions: SessionRow[], dailyGoal: number): UserStats {
  const totalXp = sessions.reduce((sum, s) => sum + s.xp, 0)
  const level = levelForXp(totalXp)

  const xpByDay = new Map<string, number>()
  for (const s of sessions) {
    const key = localDateKey(new Date(s.played_at))
    xpByDay.set(key, (xpByDay.get(key) ?? 0) + s.xp)
  }

  const today = new Date()
  const todayXp = xpByDay.get(localDateKey(today)) ?? 0

  const weekStart = startOfIsoWeek(today)
  const weekXp = sessions
    .filter((s) => new Date(s.played_at) >= weekStart)
    .reduce((sum, s) => sum + s.xp, 0)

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
    weekXp,
    dailyGoal,
    streak,
  }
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
  return computeStats(data ?? [], dailyGoal)
}

export interface ScoreboardEntry {
  profile: Profile
  stats: UserStats
  mastered: number
}

// Both household members, side by side.
export async function fetchScoreboard(): Promise<ScoreboardEntry[]> {
  const since = new Date()
  since.setDate(since.getDate() - 366)
  const [profilesRes, sessionsRes, masteredRes] = await Promise.all([
    supabase.from('profiles').select('*'),
    supabase.from('game_sessions').select('user_id, xp, played_at').gte('played_at', since.toISOString()),
    supabase.from('srs_state').select('user_id, word_id').gte('interval_days', MASTERED_INTERVAL_DAYS),
  ])
  const profiles = (profilesRes.data as Profile[]) ?? []
  const sessions = (sessionsRes.data as SessionRow[]) ?? []
  const mastered = masteredRes.data ?? []

  return profiles
    .filter((p) => p.target_language)
    .map((profile) => ({
      profile,
      stats: computeStats(sessions.filter((s) => s.user_id === profile.id), profile.daily_goal),
      mastered: mastered.filter((m) => m.user_id === profile.id).length,
    }))
    .sort((a, b) => b.stats.weekXp - a.stats.weekXp)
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

export function startOfIsoWeek(d: Date): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const day = (out.getDay() + 6) % 7 // Monday = 0
  out.setDate(out.getDate() - day)
  return out
}

// ISO week key like 2026-W27.
export function isoWeekKey(d: Date = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - day + 3) // nearest Thursday
  const year = date.getUTCFullYear()
  const yearStart = new Date(Date.UTC(year, 0, 1))
  const week = Math.ceil(((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7)
  return `${year}-W${String(week).padStart(2, '0')}`
}
