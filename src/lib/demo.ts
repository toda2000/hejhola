import seeds from './demo-data.json'
import type { Language } from './types'
import type { SupabaseClient } from '@supabase/supabase-js'

type Row = Record<string, any>
type Database = Record<string, Row[]>
const ES_ID = '10000000-0000-4000-8000-000000000001'
const SV_ID = '10000000-0000-4000-8000-000000000002'
const storageKey = 'hejhola-demo-data-v1'

function createData(): Database {
  const packs = seeds.packs.map((pack, i) => ({
    ...pack,
    id: `20000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    owner_id: null,
  }))
  const words = seeds.words.map((word, i) => ({
    ...word,
    id: `30000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
    pack_id: packs.find((p) => p.slug === word.slug)!.id,
    created_at: new Date(0).toISOString(),
  }))
  const profiles = [
    {
      id: ES_ID,
      display_name: 'Luca',
      target_language: 'es',
      daily_goal: 30,
      mascot: 'llama',
    },
    {
      id: SV_ID,
      display_name: 'Alma',
      target_language: 'sv',
      daily_goal: 30,
      mascot: 'moose',
    },
  ]
  const game_sessions: Row[] = [],
    review_log: Row[] = []
  for (let day = 0; day < 30; day++) {
    if (day === 0 || day % 6 === 4) continue
    const time = new Date()
    time.setDate(time.getDate() - day)
    time.setHours(12, 0, 0, 0)
    for (const profile of profiles) {
      game_sessions.push({
        id: crypto.randomUUID(),
        user_id: profile.id,
        xp: profile.id === ES_ID ? 36 : 32,
        score: 9,
        game_type: 'flashcards',
        duration_s: 160,
        played_at: time.toISOString(),
      })
      for (let answer = 0; answer < 16; answer++)
        review_log.push({
          id: crypto.randomUUID(),
          user_id: profile.id,
          word_id: words[answer].id,
          game_type: answer % 2 ? 'type_translation' : 'multiple_choice',
          correct: answer !== day % 12,
          grade: answer === day % 12 ? 'again' : 'good',
          created_at: time.toISOString(),
        })
    }
  }
  return {
    profiles,
    packs,
    words,
    game_sessions,
    review_log,
    user_pack_state: profiles.flatMap((p) =>
      packs
        .filter((pack) => pack.level === 1)
        .map((pack) => ({ user_id: p.id, pack_id: pack.id, active: true })),
    ),
    srs_state: profiles.flatMap((p) =>
      words
        .slice(0, 42)
        .map((word, i) => ({
          user_id: p.id,
          word_id: word.id,
          ease: 2.5,
          interval_days: i < 30 ? 8 : 1,
          reps: i < 30 ? 3 : 1,
          lapses: i % 11 === 0 ? 2 : 0,
          due_at: new Date(
            Date.now() + (i < 36 ? 86400000 : -86400000),
          ).toISOString(),
          created_at: new Date(Date.now() - 86400000 * 14).toISOString(),
          updated_at: new Date(Date.now() - 86400000).toISOString(),
        })),
    ),
    starred_words: profiles.flatMap((p) =>
      words.slice(0, 6).map((w) => ({ user_id: p.id, word_id: w.id })),
    ),
    duels: [],
    duel_results: [],
    practice_events: [],
  }
}

export function createDemoClient(language: Language): SupabaseClient {
  let db: Database
  try {
    db = JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? createData()
  } catch {
    db = createData()
  }
  db.learning_progress ??= []
  const userId = language === 'es' ? ES_ID : SV_ID
  const persist = () => localStorage.setItem(storageKey, JSON.stringify(db))
  persist()
  const session = {
    access_token: 'demo',
    refresh_token: 'demo',
    user: { id: userId },
    expires_at: Math.floor(Date.now() / 1000) + 86400,
  }

  class Query {
    private filters: ((row: Row) => boolean)[] = []
    private orders: { column: string; ascending: boolean }[] = []
    private offset = 0
    private max = Infinity
    private singular = false
    private optional = false
    private count = false
    private head = false
    private operation = 'select'
    private payload: Row[] = []
    private returnRows = false
    private conflict: string[] = []
    private ignoreDuplicates = false
    private table: string
    constructor(table: string) {
      this.table = table
    }
    select(_columns = '*', options: { count?: string; head?: boolean } = {}) {
      this.count = !!options.count
      this.head = !!options.head
      this.returnRows = true
      return this
    }
    eq(k: string, v: unknown) {
      this.filters.push((r) => r[k] === v)
      return this
    }
    is(k: string, v: unknown) {
      return this.eq(k, v)
    }
    in(k: string, values: unknown[]) {
      this.filters.push((r) => values.includes(r[k]))
      return this
    }
    gt(k: string, v: any) {
      this.filters.push((r) => r[k] > v)
      return this
    }
    gte(k: string, v: any) {
      this.filters.push((r) => r[k] >= v)
      return this
    }
    lte(k: string, v: any) {
      this.filters.push((r) => r[k] <= v)
      return this
    }
    order(column: string, options: { ascending?: boolean } = {}) {
      this.orders.push({ column, ascending: options.ascending !== false })
      return this
    }
    limit(n: number) {
      this.max = n
      return this
    }
    range(from: number, to: number) {
      this.offset = from
      this.max = to - from + 1
      return this
    }
    single() {
      this.singular = true
      return this
    }
    maybeSingle() {
      this.singular = true
      this.optional = true
      return this
    }
    insert(rows: Row | Row[]) {
      this.operation = 'insert'
      this.payload = Array.isArray(rows) ? rows : [rows]
      return this
    }
    upsert(
      rows: Row | Row[],
      options: { onConflict?: string; ignoreDuplicates?: boolean } = {},
    ) {
      this.insert(rows)
      this.operation = 'upsert'
      this.conflict = options.onConflict?.split(',') ?? []
      this.ignoreDuplicates = !!options.ignoreDuplicates
      return this
    }
    update(row: Row) {
      this.operation = 'update'
      this.payload = [row]
      return this
    }
    delete() {
      this.operation = 'delete'
      return this
    }
    async execute(): Promise<{ data: any; error: any; count?: number }> {
      const table = db[this.table] ?? (db[this.table] = [])
      let rows = table.filter((r) => this.filters.every((f) => f(r)))
      if (this.operation === 'delete') {
        db[this.table] = table.filter((r) => !rows.includes(r))
      } else if (this.operation === 'update') {
        rows.forEach((r) => Object.assign(r, this.payload[0]))
      } else if (this.operation === 'insert' || this.operation === 'upsert') {
        rows = []
        for (const item of this.payload) {
          const keys = this.conflict.length
            ? this.conflict
            : 'user_id' in item && 'word_id' in item
              ? ['user_id', 'word_id']
              : 'user_id' in item && 'pack_id' in item
                ? ['user_id', 'pack_id']
                : ['id']
          const existing = table.find((r) =>
            keys.every((k) => item[k] !== undefined && r[k] === item[k]),
          )
          if (existing && this.operation === 'upsert') {
            if (!this.ignoreDuplicates) {
              Object.assign(existing, item)
              rows.push(existing)
            }
          } else {
            if (
              this.table === 'words' &&
              table.some(
                (r) =>
                  r.pack_id === item.pack_id &&
                  r.sv === item.sv &&
                  r.es === item.es,
              )
            )
              return {
                data: null,
                error: {
                  code: '23505',
                  message: 'That word pair already exists.',
                },
              }
            const row = {
              id: crypto.randomUUID(),
              created_at: new Date().toISOString(),
              ...item,
            }
            table.push(row)
            rows.push(row)
          }
        }
      }
      if (this.operation !== 'select') persist()
      const count = rows.length
      rows = [...rows]
        .sort((a, b) => {
          for (const order of this.orders) {
            const result =
              a[order.column] < b[order.column]
                ? -1
                : a[order.column] > b[order.column]
                  ? 1
                  : 0
            if (result) return order.ascending ? result : -result
          }
          return 0
        })
        .slice(this.offset, this.offset + this.max)
        .map((r) => ({
          ...r,
          ...(this.table === 'packs'
            ? {
                words: [
                  { count: db.words.filter((w) => w.pack_id === r.id).length },
                ],
              }
            : {}),
          ...(['srs_state', 'starred_words'].includes(this.table)
            ? { words: db.words.find((w) => w.id === r.word_id) ?? null }
            : {}),
        }))
      if (this.singular && rows.length !== 1 && !this.optional)
        return {
          data: null,
          error: { code: 'PGRST116', message: 'This item could not be found.' },
        }
      return {
        data: this.head
          ? null
          : this.singular
            ? (rows[0] ?? null)
            : this.operation === 'select' || this.returnRows
              ? rows
              : null,
        error: null,
        ...(this.count ? { count } : {}),
      }
    }
    then(
      resolve: (value: any) => unknown,
      reject?: (error: unknown) => unknown,
    ) {
      return this.execute().then(resolve, reject)
    }
  }

  return {
    from: (table: string) => new Query(table),
    rpc: async (
      _name: string,
      args: { p_event_id: string; p_kind: string; p_payload: Row },
    ) => {
      if (db.practice_events.some((e) => e.id === args.p_event_id))
        return { data: null, error: null }
      if (_name === 'record_learning_activity') {
        const p = args.p_payload
        const old = db.learning_progress.find(r => r.user_id === p.user_id && r.kind === p.kind && r.content_id === p.content_id && r.language === p.language)
        const completed = old?.completed_at
        await new Query('learning_progress').upsert({
          ...p, position: Math.max(old?.position ?? 0, p.position),
          completed_at: p.complete ? p.updated_at : completed ?? null,
          updated_at: old && old.updated_at > p.updated_at ? old.updated_at : p.updated_at,
        }, { onConflict: 'user_id,kind,content_id,language' }).execute()
        if (p.complete && (p.kind === 'speaking' || !completed))
          await new Query('game_sessions').insert({
            user_id: p.user_id, game_type: p.kind + ':' + p.language + ':' + p.content_id,
            xp: 15, score: 0, duration_s: p.duration_s, played_at: p.updated_at,
          }).execute()
        db.practice_events.push({ id: args.p_event_id })
        persist()
        return { data: null, error: null }
      }
      if (args.p_kind === 'review')
        await new Query('srs_state').upsert(args.p_payload.srs).execute()
      await new Query(
        args.p_kind === 'session' ? 'game_sessions' : 'review_log',
      )
        .insert(args.p_kind === 'session' ? args.p_payload : args.p_payload.log)
        .execute()
      db.practice_events.push({ id: args.p_event_id })
      persist()
      return { data: null, error: null }
    },
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe() {} } },
      }),
      signOut: async () => {
        sessionStorage.removeItem('hejhola-demo')
        location.assign('/?demo=off')
        return { error: null }
      },
    },
  } as unknown as SupabaseClient
}
