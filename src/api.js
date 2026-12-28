// Calls to the Outreach Pulse backend. The address comes from config.js (CONFIG.API_URL).
const BASE = `${window.CONFIG?.API_URL ?? ''}/api/outreach`

// Sent when the database is resting (its monthly time is used up), so the whole app can show a calm message.
export const RESTING_EVENT = 'outreach:resting'

export class ApiError extends Error {
  constructor(message, code) {
    super(message)
    this.code = code
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.')
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    if (data.code === 'database_resting') window.dispatchEvent(new Event(RESTING_EVENT))
    throw new ApiError(data.error || 'Something went wrong. Please try again.', data.code)
  }

  return res.status === 204 ? null : res.json()
}
