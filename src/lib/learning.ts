import { useEffect, useState, useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import { outbox, queuePractice } from './writes'
import type { Language } from './types'

export type LearningProgress = {
  user_id: string; kind: 'story' | 'speaking'; content_id: string; language: Language
  position: number; completed_at: string | null; updated_at: string
}

export function recordLearning(user: string, kind: LearningProgress['kind'], content: string, language: Language,
  position: number, complete = false, duration = 0) {
  queuePractice(user, 'activity', {
    user_id: user, kind, content_id: content, language, position, complete,
    duration_s: Math.min(86400, Math.max(0, Math.round(duration))), updated_at: new Date().toISOString(),
  })
}

export function useLearningProgress(user: string) {
  const revision = useSyncExternalStore(outbox.subscribe, outbox.snapshot)
  const [saved, setSaved] = useState<LearningProgress[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    void supabase.from('learning_progress').select('*').eq('user_id', user).then(({ data, error: failed }) => {
      if (!alive) return
      setError(!!failed)
      if (!failed) { setSaved(data ?? []); setLoaded(true) }
    })
    return () => { alive = false }
  }, [user, revision])
  const rows = [...saved]
  for (const event of outbox.pending(user).filter(e => e.kind === 'activity')) {
    const pending = event.payload as unknown as LearningProgress & { complete: boolean }
    const index = rows.findIndex(r => r.kind === pending.kind && r.content_id === pending.content_id && r.language === pending.language)
    const old = rows[index]
    const merged = { ...pending, position: Math.max(old?.position ?? 0, pending.position),
      completed_at: pending.complete && (!old?.completed_at || pending.updated_at > old.completed_at) ? pending.updated_at : old?.completed_at ?? null }
    if (index < 0) rows.push(merged)
    else rows[index] = merged
  }
  return { rows: rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at)), loaded, error }
}
