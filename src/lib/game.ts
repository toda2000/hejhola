import { queuePractice } from './writes'
import { buildQueue } from './queue'
import type { QueueItem } from './queue'
import { NEW_CARD, isCorrect, review } from './srs'
import type { SrsResult } from './srs'
import type { Grade, Word } from './types'

export const ROUND_SIZE = 10
export const COMPLETION_BONUS_XP = 5

export interface Round {
  items: QueueItem[]
  pool: Word[]
}

// Games draw a round from the same SRS queue flashcards use, so every
// game advances the same schedule.
export async function buildRound(userId: string, size: number = ROUND_SIZE): Promise<Round> {
  const queue = await buildQueue(userId)
  return { items: queue.items.slice(0, size), pool: queue.pool }
}

// Record one answered word: update SRS state and log the review.
// Returns the new SRS fields so callers can requeue the card if needed.
export function submitAnswer(
  userId: string,
  item: QueueItem,
  grade: Grade,
  gameType: string,
  responseMs: number,
): SrsResult {
  const next = review(item.srs ?? { ...NEW_CARD }, grade)
  const timestamp = new Date().toISOString()
  const srs = { user_id: userId, word_id: item.word.id, ease: next.ease, interval_days: next.interval_days, reps: next.reps, lapses: next.lapses, due_at: next.due_at.toISOString(), updated_at: timestamp }
  item.srs = srs
  queuePractice(userId, 'review', { srs, log: { user_id: userId, word_id: item.word.id, game_type: gameType, grade, correct: isCorrect(grade), response_ms: responseMs, created_at: timestamp } })
  return next
}

// Statistics-only logging for answers that must not touch the SRS
// schedule (padded arcade words, article drills). Keeps the progress
// page honest about all practice, not just due-queue reviews.
export function logAnswer(
  userId: string,
  wordId: string,
  correct: boolean,
  gameType: string,
  responseMs: number,
): void {
  queuePractice(userId, 'log', { log: {
    user_id: userId,
    word_id: wordId,
    game_type: gameType,
    grade: correct ? 'good' : 'again',
    correct,
    response_ms: responseMs,
    created_at: new Date().toISOString(),
  } })
}

export function finishGame(
  userId: string,
  gameType: string,
  score: number,
  xp: number,
  startedAtMs: number,
): void {
  queuePractice(userId, 'session', {
    user_id: userId,
    game_type: gameType,
    score,
    xp,
    duration_s: Math.round((Date.now() - startedAtMs) / 1000),
    played_at: new Date().toISOString(),
  })
}

// Arcade games often need more words than are due. Queue items carry SRS
// weight; padded pool words are for gameplay only (no SRS writes, so a
// not-yet-due word never gets its interval reset by an arcade round).
export interface ArcadeItem {
  item: QueueItem
  srsEligible: boolean
}

export function padItems(round: Round, filter: (w: Word) => boolean, count: number): ArcadeItem[] {
  const queueItems: ArcadeItem[] = round.items
    .filter((i) => filter(i.word))
    .slice(0, count)
    .map((item) => ({ item, srsEligible: true }))
  const used = new Set(queueItems.map((i) => i.item.word.id))
  const padded: ArcadeItem[] = shuffleArr(round.pool.filter((w) => filter(w) && !used.has(w.id)))
    .slice(0, Math.max(0, count - queueItems.length))
    .map((word) => ({ item: { word, srs: null }, srsEligible: false }))
  return [...queueItems, ...padded]
}

// Distractors: same pack first, then anywhere in the pool.
export function pickDistractors(pool: Word[], answer: Word, count: number): Word[] {
  const candidates = pool.filter((w) => w.id !== answer.id && w.sv !== answer.sv && w.es !== answer.es)
  const samePack = shuffleArr(candidates.filter((w) => w.pack_id === answer.pack_id))
  const rest = shuffleArr(candidates.filter((w) => w.pack_id !== answer.pack_id))
  return [...samePack, ...rest].slice(0, count)
}

export function shuffleArr<T>(arr: T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
