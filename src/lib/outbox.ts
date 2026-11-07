export interface PracticeEvent {
  id: string
  userId: string
  kind: 'review' | 'log' | 'session' | 'activity'
  payload: Record<string, unknown>
  srsSaved?: boolean
}
export interface OutboxStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
export class PracticeOutbox {
  private entries: PracticeEvent[]
  private running = false
  private listeners = new Set<() => void>()
  private revision = 0
  error: string | null = null
  durable = true
  private storage: OutboxStorage
  private key: string
  constructor(storage: OutboxStorage, key: string) {
    this.storage = storage
    this.key = key
    try {
      this.entries = JSON.parse(storage.getItem(key) ?? '[]')
    } catch {
      this.entries = []
    }
    if (!Array.isArray(this.entries)) this.entries = []
    this.entries = this.entries.filter(
      (event) =>
        event &&
        typeof event.id === 'string' &&
        typeof event.userId === 'string' &&
        ['review', 'log', 'session', 'activity'].includes(event.kind) &&
        event.payload &&
        typeof event.payload === 'object',
    )
  }
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  snapshot = () => this.revision
  pending(userId: string) {
    return this.entries.filter((event) => event.userId === userId)
  }
  private persist() {
    try {
      this.storage.setItem(this.key, JSON.stringify(this.entries))
      this.durable = true
    } catch {
      this.durable = false
      this.error =
        'Browser storage is full. Keep this tab open and retry saving.'
    }
    this.revision++
    this.listeners.forEach((listener) => listener())
  }
  enqueue(event: PracticeEvent) {
    this.entries.push(event)
    this.persist()
  }
  async flush(
    userId: string,
    send: (event: PracticeEvent) => Promise<void>,
    stillCurrent: () => boolean = () => true,
  ) {
    if (this.running) return
    this.running = true
    this.error = null
    this.persist()
    try {
      while (stillCurrent()) {
        const event = this.entries.find((item) => item.userId === userId)
        if (!event) break
        try {
          await send(event)
          this.entries = this.entries.filter((item) => item.id !== event.id)
          this.persist()
        } catch {
          this.error =
            'Your practice is saved on this device, but has not synced yet.'
          this.persist()
          break
        }
      }
    } finally {
      this.running = false
    }
  }
}
