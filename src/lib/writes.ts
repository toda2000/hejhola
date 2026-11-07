import { supabase, isDemo } from './supabase'
import { PracticeOutbox } from './outbox'
import type { PracticeEvent } from './outbox'
import type { SrsState } from './types'
export const outbox = new PracticeOutbox(
  {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  },
  isDemo ? 'hejhola-demo-outbox' : 'hejhola-practice-outbox-v1',
)
let currentUser: string | null = null
let rpcAvailable: boolean | null = null
export function setPracticeUser(userId: string | null) {
  currentUser = userId
  if (userId) void flushPractice()
}
async function sendEvent(event: PracticeEvent): Promise<void> {
  if (currentUser !== event.userId) throw new Error('Account changed')
  if (event.kind === 'activity') {
    const result = await supabase.rpc('record_learning_activity', { p_event_id: event.id, p_payload: event.payload })
    if (result.error) throw result.error
    return
  }
  if (rpcAvailable !== false) {
    const result = await supabase.rpc('record_practice', {
      p_event_id: event.id,
      p_kind: event.kind,
      p_payload: event.payload,
    })
    if (!result.error) {
      rpcAvailable = true
      return
    }
    if (result.error.code !== 'PGRST202' && result.error.code !== '42883')
      throw result.error
    rpcAvailable = false
  }
  // Compatible with the old schema. Migration 007 adds atomic, idempotent retries.
  if (event.kind === 'review' && !event.srsSaved) {
    const result = await supabase
      .from('srs_state')
      .upsert(event.payload.srs as Record<string, unknown>)
    if (result.error) throw result.error
    event.srsSaved = true
  }
  if (currentUser !== event.userId) throw new Error('Account changed')
  const result = await supabase
    .from(event.kind === 'session' ? 'game_sessions' : 'review_log')
    .insert(
      (event.kind === 'session' ? event.payload : event.payload.log) as Record<
        string,
        unknown
      >,
    )
  if (result.error) throw result.error
}
export function queuePractice(
  userId: string,
  kind: PracticeEvent['kind'],
  payload: Record<string, unknown>,
) {
  outbox.enqueue({ id: crypto.randomUUID(), userId, kind, payload })
  void flushPractice()
}
export async function flushPractice() {
  const user = currentUser
  if (!user || !navigator.onLine) return
  await outbox.flush(user, sendEvent, () => currentUser === user)
  if (currentUser && currentUser !== user) void flushPractice()
}
export function pendingSrs(userId: string): SrsState[] {
  return outbox
    .pending(userId)
    .filter((event) => event.kind === 'review')
    .map((event) => event.payload.srs as SrsState)
}
window.addEventListener('online', () => void flushPractice())
window.addEventListener('focus', () => void flushPractice())
