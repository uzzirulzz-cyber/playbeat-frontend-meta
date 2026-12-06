import { useCallback, useMemo, useState } from 'react'
import { buildSeed, type Seed } from './seed'

const DB_KEY = 'pb_console_db_v1'

function load(): Seed {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Seed
      if (parsed && Array.isArray(parsed.products) && parsed.products.length > 0) return parsed
    }
  } catch {
    /* fall through to reseed */
  }
  const seed = buildSeed()
  localStorage.setItem(DB_KEY, JSON.stringify(seed))
  return seed
}

export function resetDb() {
  localStorage.removeItem(DB_KEY)
}

export function useDb() {
  const [db, setDb] = useState<Seed>(load)

  const mutate = useCallback((fn: (draft: Seed) => Seed) => {
    setDb((prev) => {
      const next = fn(structuredClone(prev))
      localStorage.setItem(DB_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const derived = useMemo(() => {
    const customerMap = new Map(db.customers.map((c) => [c.id, c]))
    const agentMap = new Map(db.agents.map((a) => [a.id, a]))
    const productMap = new Map(db.products.map((p) => [p.sku, p]))
    const paidOrders = db.orders.filter((o) => o.status === 'paid')
    const totalRevenue = paidOrders.reduce((s, o) => s + o.amount, 0)
    const prevCutoff = Date.now() - 60 * 86400_000
    const recentRevenue = paidOrders
      .filter((o) => +new Date(o.date) > prevCutoff)
      .reduce((s, o) => s + o.amount, 0)
    const aov = paidOrders.length ? totalRevenue / paidOrders.length : 0
    return { customerMap, agentMap, productMap, paidOrders, totalRevenue, recentRevenue, aov }
  }, [db])

  return { db, mutate, ...derived }
}

export type Db = ReturnType<typeof useDb>
