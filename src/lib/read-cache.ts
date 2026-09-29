import type { SupabaseClient } from '@supabase/supabase-js'
let user: string | null = null
const prefix = 'hejhola-read-v1:'
export function setReadUser(id: string | null) {
  user = id
}
export async function clearReadCache(id: string) {
  for (const key of Object.keys(localStorage))
    if (key.startsWith(`${prefix}${id}:`)) localStorage.removeItem(key)
  if ('caches' in window)
    for (const key of await caches.keys())
      if (key.startsWith('supabase-')) await caches.delete(key)
}
// The cache is scoped to the authenticated account and never stores credentials.
export function withReadCache(client: SupabaseClient): SupabaseClient {
  return new Proxy(client, {
    get(target, property) {
      if (property !== 'from') {
        const value = Reflect.get(target, property)
        return typeof value === 'function' ? value.bind(target) : value
      }
      return (table: string) => {
        let reading = true
        const wrap = (query: any): any =>
          new Proxy(query, {
            get(builder, method) {
              if (
                ['insert', 'upsert', 'update', 'delete'].includes(
                  String(method),
                )
              )
                reading = false
              if (method === 'then')
                return (
                  resolve: (value: any) => unknown,
                  reject?: (error: unknown) => unknown,
                ) => {
                  const account = user
                  const key =
                    account && reading
                      ? `${prefix}${account}:${builder.url.toString()}:${builder.method}`
                      : null
                  return Promise.resolve(builder)
                    .then((result: any) => {
                      if (key && user === account) {
                        if (!result.error) {
                          try {
                            localStorage.setItem(
                              key,
                              JSON.stringify({ at: Date.now(), result }),
                            )
                          } catch {
                            /* Cache is optional. */
                          }
                        } else if (!navigator.onLine) {
                          try {
                            const cached = JSON.parse(
                              localStorage.getItem(key) ?? 'null',
                            )
                            if (
                              cached &&
                              Date.now() - cached.at < 14 * 86400000
                            )
                              return cached.result
                          } catch {
                            /* Fall through to the real error. */
                          }
                        }
                      }
                      return result
                    })
                    .then(resolve, reject)
                }
              const value = Reflect.get(builder, method)
              return typeof value === 'function'
                ? (...args: unknown[]) => wrap(value.apply(builder, args))
                : value
            },
          })
        return wrap(target.from(table))
      }
    },
  })
}

if ('caches' in window)
  void caches
    .keys()
    .then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('supabase-'))
          .map((key) => caches.delete(key)),
      ),
    )
    .catch(() => {})
