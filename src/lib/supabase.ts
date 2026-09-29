import { withReadCache } from './read-cache'
import { createClient } from '@supabase/supabase-js'
import type { Language } from './types'
const choice = new URLSearchParams(location.search).get('demo')
if (choice === 'off') sessionStorage.removeItem('hejhola-demo')
else if (choice === 'sv' || choice === 'es')
  sessionStorage.setItem('hejhola-demo', choice)
const language = sessionStorage.getItem('hejhola-demo')
export const isDemo = language === 'sv' || language === 'es'
export const configured = !!(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
)
export const supabase = isDemo
  ? (await import('./demo')).createDemoClient(language as Language)
  : withReadCache(
      createClient(
        import.meta.env.VITE_SUPABASE_URL || 'https://unconfigured.invalid',
        import.meta.env.VITE_SUPABASE_ANON_KEY || 'unconfigured',
      ),
    )
