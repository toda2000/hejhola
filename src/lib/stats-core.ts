export interface SessionRow {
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
export function computeStats(
  sessions: SessionRow[],
  dailyGoal: number,
): UserStats {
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
  let gap = false
  let enoughBeforeGap = 0
  const cursor = new Date(today)
  if (todayXp >= dailyGoal) streak = 1
  cursor.setDate(cursor.getDate() - 1)
  for (let i = 0; i < 3660; i++) {
    if ((xpByDay.get(localDateKey(cursor)) ?? 0) >= dailyGoal) {
      streak++
      if (gap) enoughBeforeGap++
    } else {
      if (gap) break
      gap = true
    }
    cursor.setDate(cursor.getDate() - 1)
  }
  if (gap && enoughBeforeGap < 7) streak -= enoughBeforeGap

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

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

export function startOfIsoWeek(d: Date): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const day = (out.getDay() + 6) % 7 // Monday = 0
  out.setDate(out.getDate() - day)
  return out
}
