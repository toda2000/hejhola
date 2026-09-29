import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { clearReadCache, setReadUser } from '../lib/read-cache'
import { setPracticeUser } from '../lib/writes'
import { errorMessage } from '../lib/data'
import type { Profile } from '../lib/types'
interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  loading: boolean
  error: string | null
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}
const AuthContext = createContext<AuthContextValue | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null),
    [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true),
    [error, setError] = useState<string | null>(null)
  const userId = session?.user.id
  const activeUser = useRef<string | null>(null)
  const loadProfile = useCallback(async (id: string) => {
    if (activeUser.current !== id) return
    const result = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single()
    if (result.error) throw result.error
    if (activeUser.current !== id) return
    setProfile(result.data as Profile)
    setError(null)
  }, [])
  useEffect(() => {
    let alive = true
    let currentId: string | null = null
    async function initialize() {
      let initialUser: string | null = null
      try {
        const result = await supabase.auth.getSession()
        if (result.error) throw result.error
        if (!alive) return
        currentId = result.data.session?.user.id ?? null
        initialUser = currentId
        activeUser.current = currentId
        setSession(result.data.session)
        setReadUser(currentId)
        setPracticeUser(currentId)
        if (currentId) await loadProfile(currentId)
      } catch (e) {
        if (alive && activeUser.current === initialUser)
          setError(
            errorMessage(
              e,
              'Your profile could not be loaded. Please reconnect and try again.',
            ),
          )
      } finally {
        if (alive && activeUser.current === initialUser) setLoading(false)
      }
    }
    void initialize()
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      const id = next?.user.id ?? null
      if (id === currentId) return
      currentId = id
      activeUser.current = id
      setSession(next)
      setReadUser(id)
      setPracticeUser(id)
      if (!id) {
        setLoading(false)
        setProfile(null)
        setError(null)
        return
      }
      setProfile(null)
      setLoading(true)
      // Defer Supabase work until the auth callback has released its lock.
      setTimeout(() => {
        if (alive)
          void loadProfile(id)
            .catch((e) => {
              if (alive && activeUser.current === id) setError(errorMessage(e))
            })
            .finally(() => {
              if (alive && activeUser.current === id) setLoading(false)
            })
      }, 0)
    })
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [loadProfile])
  const refreshProfile = useCallback(async () => {
    if (userId) {
      try {
        await loadProfile(userId)
      } catch (e) {
        setError(errorMessage(e))
        throw e
      }
    }
  }, [userId, loadProfile])
  const signOut = useCallback(async () => {
    if (userId) await clearReadCache(userId)
    const result = await supabase.auth.signOut()
    if (result.error) {
      setError('Could not sign out. Please try again.')
      return
    }
    setSession(null)
    setProfile(null)
    setReadUser(null)
    setPracticeUser(null)
  }, [userId])
  return (
    <AuthContext.Provider
      value={{ session, profile, loading, error, refreshProfile, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
