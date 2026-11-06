import { useEffect, useState } from 'react'

export function useScreenAwake(active: boolean) {
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    setUnavailable(false)
    if (!active) return
    let disposed = false
    let pending = false
    let lock: WakeLockSentinel | undefined
    function released() {
      if (!disposed && !document.hidden) setUnavailable(true)
    }
    async function acquire() {
      if (document.hidden || pending || (lock && !lock.released)) return
      pending = true
      try {
        const next = await navigator.wakeLock.request('screen')
        if (disposed) { await next.release(); return }
        lock = next
        lock.addEventListener('release', released, { once: true })
        setUnavailable(lock.released)
      } catch {
        if (!disposed) setUnavailable(true)
      } finally { pending = false }
    }
    void acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', acquire)
      lock?.removeEventListener('release', released)
      void lock?.release().catch(() => {})
    }
  }, [active])
  return active && unavailable
}
