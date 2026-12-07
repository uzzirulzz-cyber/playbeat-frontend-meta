/**
 * Real API client for the PlayBeat Admin API (playbeat-admin-api worker).
 * Every number shown in the console comes from here — no demo data anywhere.
 */

export const API_BASE = 'https://api.playbeat.digital'

export type Row = Record<string, unknown>

export interface Overview {
  totalRevenue: number
  currency: string
  paidRevenueUsd?: number
  pendingRevenuePkr?: number
  pendingRevenueUsd?: number
  totalOrders: number
  storefrontOrders?: number
  crmOrders?: number
  totalUsers: number
  totalProducts: number
  catalogSections?: { businessServices?: number; liveTvChannels?: number; liveTvPlans?: number }
  inStock: number
  lowStock: number
  outOfStock: number
  paidOrders: number
  pendingOrders: number
  source: string
  lastUpdated: string
}

export interface AnalyticsSummary {
  connected: boolean
  reason?: string
  users?: number | null
  sessions?: number | null
  pageviews?: number | null
  topPages?: Row[]
}

export interface AdSenseSummary {
  connected: boolean
  reason?: string
  estimatedEarnings?: number | null
  impressions?: number | null
  clicks?: number | null
  ctr?: number | null
}

export interface Health {
  ok: boolean
  service?: string
  endpoints?: string[]
}

export interface MetaSummary {
  connected: boolean
  reason?: string
  page?: { id: string; name: string } | null
  followers?: number | null
  insights?: { views?: number; engagements?: number; follows?: number; range?: string } | null
}

export type EndpointKey = 'health' | 'overview' | 'orders' | 'products' | 'users' | 'inquiries' | 'analytics' | 'adsense' | 'meta'

export const ENDPOINTS: { key: EndpointKey; path: string; label: string }[] = [
  { key: 'health', path: '/api/health', label: 'Health' },
  { key: 'overview', path: '/api/overview', label: 'Overview' },
  { key: 'orders', path: '/api/orders', label: 'Orders' },
  { key: 'products', path: '/api/products', label: 'Products' },
  { key: 'users', path: '/api/users', label: 'Users' },
  { key: 'inquiries', path: '/api/inquiries', label: 'Inquiries' },
  { key: 'analytics', path: '/api/analytics/summary', label: 'Analytics (GA4)' },
  { key: 'adsense', path: '/api/adsense/summary', label: 'AdSense' },
  { key: 'meta', path: '/api/meta/summary', label: 'Meta (Facebook)' },
]

/* ---- session token (issued by POST /api/auth/login, verified by the worker) ---- */

export const TOKEN_KEY = 'pb_admin_token'
export const SESSION_HOURS = 12

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    /* storage unavailable — session won't survive reload */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

/** Fired whenever the API answers 401 so the auth layer can drop the session. */
export const UNAUTHORIZED_EVENT = 'pb:unauthorized'

export class UnauthorizedError extends Error {
  constructor(path: string) {
    super(`${path} → HTTP 401 (unauthorized)`)
    this.name = 'UnauthorizedError'
  }
}

function authHeaders(): Record<string, string> {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { cache: 'no-store', signal, headers: authHeaders() })
  if (res.status === 401) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    throw new UnauthorizedError(path)
  }
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`)
  return (await res.json()) as T
}

export interface LoginResult {
  ok: boolean
  token: string
  tokenType?: string
  expiresIn: number
}

export async function login(username: string, password: string): Promise<LoginResult> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  const data = (await res.json().catch(() => ({}))) as Partial<LoginResult> & { error?: string }
  if (!res.ok || !data.token) {
    throw new Error(data.error || `Login failed (HTTP ${res.status})`)
  }
  return data as LoginResult
}

/** Coerce an unknown cell to a display string. */
export function displayValue(v: unknown): string {
  if (v === null || v === undefined) return '—'
  if (typeof v === 'boolean') return v ? 'yes' : 'no'
  if (typeof v === 'string') return v
  if (typeof v === 'number') return String(v)
  try {
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
}

/** First present key among `keys` in the row, or undefined. */
export function pickField(row: Row, keys: string[]): unknown {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && row[k] !== '') return row[k]
  }
  return undefined
}

/** True when the value looks like a money field. */
export function isMoneyKey(key: string): boolean {
  return /amount|price|revenue|total|spent|budget|earnings|value|pkr|usd/i.test(key)
}

/** True when the value looks like a date/timestamp field. */
export function isDateKey(key: string): boolean {
  return /date|time|created|updated|joined|issued|due|_at$/i.test(key)
}

export function isStatusKey(key: string): boolean {
  return /status$/i.test(key) || /^state$/i.test(key)
}

export function formatMoney(n: number, currency = 'PKR'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n)
  } catch {
    return `${n.toLocaleString()} ${currency}`
  }
}

export function looksLikeDate(v: unknown): boolean {
  if (typeof v !== 'string' && typeof v !== 'number') return false
  const t = new Date(v).getTime()
  return Number.isFinite(t) && !Number.isNaN(t)
}
