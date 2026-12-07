/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  apiGet, ENDPOINTS, type AdSenseSummary, type AnalyticsSummary, type Health, type MetaSummary, type Overview, type Row,
} from './api'

export interface Snapshot {
  health: Health | null
  overview: Overview | null
  orders: Row[]
  products: Row[]
  productsTotal: number | null
  productsNote: string
  users: Row[]
  inquiries: Row[]
  analytics: AnalyticsSummary | null
  adsense: AdSenseSummary | null
  meta: MetaSummary | null
  fetchedAt: string | null
  errors: Partial<Record<string, string>>
}

const EMPTY: Snapshot = {
  health: null,
  overview: null,
  orders: [],
  products: [],
  productsTotal: null,
  productsNote: '',
  users: [],
  inquiries: [],
  analytics: null,
  adsense: null,
  meta: null,
  fetchedAt: null,
  errors: {},
}

interface DataCtx {
  snap: Snapshot
  loading: boolean
  refreshing: boolean
  refresh: () => void
}

const Ctx = createContext<DataCtx | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [snap, setSnap] = useState<Snapshot>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const first = useRef(true)
  const run = useRef(0)

  const fetchAll = useCallback(async () => {
    const id = ++run.current
    if (first.current) setLoading(true)
    else setRefreshing(true)
    first.current = false

    const results = await Promise.allSettled(
      ENDPOINTS.map((e) => apiGet<unknown>(e.path))
    )

    if (id !== run.current) return // superseded by a newer refresh

    const next: Snapshot = { ...EMPTY, fetchedAt: new Date().toISOString(), errors: {} }
    results.forEach((r, i) => {
      const key = ENDPOINTS[i].key
      if (r.status !== 'fulfilled') {
        next.errors[key] = r.reason instanceof Error ? r.reason.message : String(r.reason)
        return
      }
      const v = r.value
      if (key === 'health') next.health = v as Health
      else if (key === 'overview') next.overview = v as Overview
      else if (key === 'orders') next.orders = Array.isArray(v) ? (v as Row[]) : []
      else if (key === 'products') {
        // /api/products returns {items,total,truncated,note} (or a plain array)
        if (Array.isArray(v)) {
          next.products = v as Row[]
          next.productsTotal = v.length
        } else {
          const obj = v as { items?: Row[]; total?: number; note?: string }
          next.products = Array.isArray(obj.items) ? obj.items : []
          next.productsTotal = typeof obj.total === 'number' ? obj.total : next.products.length
          next.productsNote = obj.note || ''
        }
      }
      else if (key === 'users') next.users = Array.isArray(v) ? (v as Row[]) : []
      else if (key === 'inquiries') next.inquiries = Array.isArray(v) ? (v as Row[]) : []
      else if (key === 'analytics') next.analytics = v as AnalyticsSummary
      else if (key === 'adsense') next.adsense = v as AdSenseSummary
      else if (key === 'meta') next.meta = v as MetaSummary
    })
    setSnap(next)
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    void fetchAll()
  }, [fetchAll])

  const value = useMemo<DataCtx>(
    () => ({ snap, loading, refreshing, refresh: () => void fetchAll() }),
    [snap, loading, refreshing, fetchAll]
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData(): DataCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useData must be used inside <DataProvider>')
  return ctx
}
