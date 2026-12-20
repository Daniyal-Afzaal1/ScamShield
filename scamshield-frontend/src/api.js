const BASE = import.meta.env?.VITE_API_URL || 'http://localhost:5000/api'
export const getToken = () => globalThis.localStorage?.getItem('token')
export const setToken = t => (t ? globalThis.localStorage?.setItem('token', t) : globalThis.localStorage?.removeItem('token'))

async function call(path, opts = {}) {
  const token = getToken()
  const res = await fetch(BASE + path, { ...opts, headers: { ...(opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }), ...opts.headers } })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(body.message || 'Request failed'), { status: res.status, errors: body.errors })
  return body.data // the backend wraps every answer as { data, message, ... }
}
const qs = o => '?' + new URLSearchParams(Object.fromEntries(Object.entries(o).filter(([, v]) => v))).toString()
export const api = {
  register: b => call('/auth/register', { method: 'POST', body: JSON.stringify(b) }),
  login: b => call('/auth/login', { method: 'POST', body: JSON.stringify(b) }),
  me: () => call('/auth/me'),
  stats: () => call('/stats'),
  trending: () => call('/entities/trending'),
  search: p => call('/entities' + qs(p)),
  entity: id => call(`/entities/${id}`),
  createReport: form => call('/reports', { method: 'POST', body: form }), // FormData with optional "evidence" file
  myReports: () => call('/reports/mine'),
  awareness: () => call('/awareness'),
  chat: (message, history = []) => call('/chat', { method: 'POST', body: JSON.stringify({ message, history }) }),
  adminQueue: p => call('/admin/reports' + qs(p)),
  adminSetStatus: (id, status, note) => call(`/admin/reports/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) }),
  adminStats: () => call('/admin/stats')
}
