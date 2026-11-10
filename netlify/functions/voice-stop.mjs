import { account, verify, hangup, AppError, json, failure } from '../lib/ai-controls.mjs'

export default async function handler(request) {
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' })
  try {
    const user = await account(request)
    const raw = await request.text()
    if (raw.length > 3000) throw new AppError(400, 'Invalid call.')
    const value = verify(JSON.parse(raw).ticket, 'stop')
    if (value.user !== user.id) throw new AppError(403, 'This call belongs to another account.')
    await hangup(value.callId)
    return json(200, { stopped: true })
  } catch (error) { return failure(error) }
}
