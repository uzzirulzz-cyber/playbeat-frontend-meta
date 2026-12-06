/**
 * Real API client for the PlayBeat Admin API (playbeat-admin-api worker).
 * Every number shown in the console comes from here — no demo data anywhere.
 */

export const API_BASE = 'https://api.playbeat.digital'

export type Row = Record<string, unknown>

export interface Overview {
  totalRevenue: number
  currency: string
  totalOrders: number
  totalUsers: number
  totalProducts: number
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

export type EndpointKey = 'health' | 'overview' | 'orders' | 'products' | 'users' | 'analytics' | 'adsense'

export const ENDPOINTS: { key: EndpointKey; path: string; label: string }[] = [
  { key: 'health', path: '/api/health', label: 'Health' },
  { key: 'overview', path: '/api/overview', label: 'Overview' },
  { key: 'orders', path: '/api/orders', label: 'Orders' },
  { key: 'products', path: '/api/products', label: 'Products' },
  { key: 'users', path: '/api/users', label: 'Users' },
  { key: 'analytics', path: '/api/analytics/summary', label: 'Analytics (GA4)' },
  { key: 'adsense', path: '/api/adsense/summary', label: 'AdSense' },
]

export async function apiGet<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, { cache: 'no-store', signal })
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`)
  return (await res.json()) as T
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
  return /^status$|state$/i.test(key)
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
