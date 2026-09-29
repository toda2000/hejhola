import { supabase } from './supabase'
import { fetchAll } from './data'
import { computeStats } from './stats-core'
import type { SessionRow, UserStats } from './stats-core'
import type { Pack, Profile } from './types'
export * from './stats-core'
export const MASTERED_INTERVAL_DAYS = 7

export async function fetchUserStats(
  userId: string,
  dailyGoal: number,
): Promise<UserStats> {
  const rows = await fetchAll<SessionRow>((from, to) =>
    supabase
      .from('game_sessions')
      .select('xp, played_at')
      .eq('user_id', userId)
      .order('id')
      .range(from, to),
  )
  return computeStats(rows, dailyGoal)
}

export interface ScoreboardEntry {
  profile: Profile
  stats: UserStats
  mastered: number
}

// Both household members, side by side.
export async function fetchScoreboard(): Promise<ScoreboardEntry[]> {
  const [profilesRes, sessionsRes, masteredRes] = await Promise.all([
    supabase.from('profiles').select('*'),
    fetchAll<SessionRow>((from, to) =>
      supabase
        .from('game_sessions')
        .select('user_id, xp, played_at')
        .order('id')
        .range(from, to),
    ),
    fetchAll<{ user_id: string; word_id: string }>((from, to) =>
      supabase
        .from('srs_state')
        .select('user_id, word_id')
        .gte('interval_days', MASTERED_INTERVAL_DAYS)
        .order('user_id')
        .order('word_id')
        .range(from, to),
    ),
  ])
  if (profilesRes.error) throw profilesRes.error
  const profiles = (profilesRes.data as Profile[]) ?? []
  const sessions = sessionsRes
  const mastered = masteredRes

  return profiles
    .filter((p) => p.target_language)
    .map((profile) => ({
      profile,
      stats: computeStats(
        sessions.filter((s) => s.user_id === profile.id),
        profile.daily_goal,
      ),
      mastered: mastered.filter((m) => m.user_id === profile.id).length,
    }))
    .sort((a, b) => b.stats.weekXp - a.stats.weekXp)
}

export interface TierMastery {
  mastered: number
  total: number
}

// Mastery progress per shared tier, purely informational: packs are never
// locked (decided 2026-07-03), the tiers just group by difficulty.
export async function fetchTierMastery(
  userId: string,
  packs: Pack[],
): Promise<Map<number, TierMastery>> {
  const { data: srs, error: srsError } = await supabase
    .from('srs_state')
    .select('word_id, interval_days')
    .eq('user_id', userId)
    .gte('interval_days', MASTERED_INTERVAL_DAYS)
  if (srsError) throw srsError
  const masteredWordIds = new Set((srs ?? []).map((r) => r.word_id))

  const shared = packs.filter((p) => !p.owner_id)
  const levels = [...new Set(shared.map((p) => p.level))].sort()
  const result = new Map<number, TierMastery>()

  for (const level of levels) {
    const packIds = shared.filter((p) => p.level === level).map((p) => p.id)
    const { data: words, error: wordsError } = await supabase
      .from('words')
      .select('id')
      .in('pack_id', packIds)
    if (wordsError) throw wordsError
    const total = (words ?? []).length
    const mastered = (words ?? []).filter((w) =>
      masteredWordIds.has(w.id),
    ).length
    result.set(level, { mastered, total })
  }
  return result
}
