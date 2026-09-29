export async function fetchAll<T>(
  query: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [],
    pageSize = 500
  for (let offset = 0; ; offset += pageSize) {
    const result = await query(offset, offset + pageSize - 1)
    if (result.error) throw result.error
    const page = (result.data ?? []) as T[]
    rows.push(...page)
    if (page.length < pageSize) return rows
  }
}
export function errorMessage(
  error: unknown,
  fallback = 'We could not load this. Check your connection and try again.',
): string {
  if (error instanceof Error)
    return /fetch|network/i.test(error.message) ? fallback : error.message
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String(error.message)
    if (!/fetch|network|JWT|token/i.test(message)) return message
  }
  return fallback
}
