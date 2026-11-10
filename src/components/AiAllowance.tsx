import { useEffect, useState } from 'react'
import { isDemo, supabase } from '../lib/supabase'

export default function AiAllowance({ refresh }: { refresh?: string }) {
  const [remaining, setRemaining] = useState<number>()
  useEffect(() => {
    if (isDemo) return
    let active = true
    void supabase.rpc('ai_budget_status').then(({ data, error }) => {
      if (active) setRemaining(error ? undefined : data?.remaining_cents)
    })
    return () => { active = false }
  }, [refresh])
  if (isDemo) return null
  return <details className="ai-allowance">
    <summary>Shared AI allowance{remaining !== undefined ? ' · $' + (remaining / 100).toFixed(2) + ' left today' : ''}</summary>
    <p>Both accounts share $2 per day for voice, translations and feedback. Resets at midnight UTC.</p>
    <p>We reserve a cautious estimate before each request, so this is an allowance, not your OpenAI bill. Failed or short sessions can still use their reservation. Stories and saved-word practice stay available.</p>
  </details>
}
