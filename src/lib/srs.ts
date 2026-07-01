import type { Grade } from './types'

// Simplified SM-2. Every game reports through this one function so all
// practice, whatever the game, advances the same review schedule.

export interface SrsFields {
  ease: number
  interval_days: number
  reps: number
  lapses: number
}

export interface SrsResult extends SrsFields {
  due_at: Date
}

export const NEW_CARD: SrsFields = { ease: 2.5, interval_days: 0, reps: 0, lapses: 0 }

const MIN_EASE = 1.3
const MAX_INTERVAL_DAYS = 365
const AGAIN_DELAY_MINUTES = 10

export function review(state: SrsFields, grade: Grade, now: Date = new Date()): SrsResult {
  let { ease, interval_days, reps, lapses } = state

  if (grade === 'again') {
    lapses += 1
    reps = 0
    interval_days = 0
    ease = Math.max(MIN_EASE, ease - 0.2)
    return { ease, interval_days, reps, lapses, due_at: addMinutes(now, AGAIN_DELAY_MINUTES) }
  }

  if (grade === 'hard') {
    ease = Math.max(MIN_EASE, ease - 0.15)
    interval_days = reps === 0 ? 1 : interval_days * 1.2
  } else if (grade === 'good') {
    interval_days = reps === 0 ? 1 : reps === 1 ? 3 : interval_days * ease
  } else {
    ease += 0.15
    interval_days = reps === 0 ? 2 : interval_days * ease * 1.3
  }

  reps += 1
  interval_days = Math.min(MAX_INTERVAL_DAYS, Math.max(1, Math.round(interval_days * 10) / 10))
  return { ease, interval_days, reps, lapses, due_at: addDays(now, interval_days) }
}

export function isCorrect(grade: Grade): boolean {
  return grade !== 'again'
}

export const XP_PER_GRADE: Record<Grade, number> = { again: 0, hard: 1, good: 2, easy: 3 }

function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000)
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000)
}
