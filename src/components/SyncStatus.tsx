import { useSyncExternalStore } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { flushPractice, outbox } from '../lib/writes'
export default function SyncStatus({
  detailed = false,
}: {
  detailed?: boolean
}) {
  const { session } = useAuth()
  useSyncExternalStore(outbox.subscribe, outbox.snapshot)
  const pending = session ? outbox.pending(session.user.id).length : 0
  if (!pending)
    return (
      <span className="sync-status saved">
        <span />
        {detailed ? 'Your practice is saved.' : 'All saved'}
      </span>
    )
  return (
    <div className="sync-status pending" role="status">
      <span />
      {!outbox.durable
        ? 'Storage full · keep this tab open'
        : !navigator.onLine || outbox.error
          ? 'Saved on this device · sync needed'
          : `Syncing ${pending} ${pending === 1 ? 'update' : 'updates'}…`}
      {(outbox.error || !navigator.onLine) && (
        <button onClick={() => void flushPractice()}>Retry</button>
      )}
    </div>
  )
}
