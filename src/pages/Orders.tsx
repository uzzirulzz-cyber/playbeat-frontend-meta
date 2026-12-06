import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Search, RefreshCw, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/shared'
import { RealTable } from '@/components/rtable'
import { useData } from '@/lib/data'
import { displayValue, pickField } from '@/lib/api'

export default function Orders() {
  const { snap, refreshing, refresh } = useData()
  const orders = snap.orders
  const currency = snap.overview?.currency ?? 'PKR'
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [tab, setTab] = useState('all')

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length }
    orders.forEach((o) => {
      const s = String(pickField(o, ['status', 'state']) ?? 'unknown').toLowerCase()
      c[s] = (c[s] ?? 0) + 1
    })
    return c
  }, [orders])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (tab !== 'all') {
        const s = String(pickField(o, ['status', 'state']) ?? 'unknown').toLowerCase()
        if (s !== tab) return false
      }
      if (needle && !Object.values(o).map((v) => displayValue(v)).join(' ').toLowerCase().includes(needle)) return false
      return true
    })
  }, [orders, q, tab])

  const statuses = useMemo(() => {
    const base = ['all', 'paid', 'pending', 'cancelled', 'refunded']
    const extra = Object.keys(counts).filter((s) => s !== 'all' && !base.includes(s))
    return [...base, ...extra]
  }, [counts])

  return (
    <div className="animate-in-fade">
      <PageHeader title="Orders" description="Live orders from /api/orders — storefront and manual rails. No demo rows.">
        <Button variant="outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2.5 p-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v)} className="w-full sm:w-auto">
            <TabsList>
              {statuses.map((s) => (
                <TabsTrigger key={s} value={s} className="capitalize">
                  {s === 'all' ? `All (${counts.all ?? 0})` : `${s} (${counts[s] ?? 0})`}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative w-full sm:ml-auto sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search orders…" className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          <RealTable
            rows={filtered}
            kind="orders"
            currency={currency}
            emptyTitle={orders.length === 0 ? 'No orders yet' : 'No orders match'}
            emptyBody={orders.length === 0
              ? '/api/orders returned an empty array — this is the real state of the store, not a demo. Orders appear here the moment they exist.'
              : 'Adjust the status filter or search query.'}
          />
        </CardContent>
      </Card>

      {orders.length === 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-[12.5px] leading-snug text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Creating orders from the console needs POST endpoints on the API (Phase 2). Until then, orders arrive from the storefront/payment rails only — the console shows them read-only so it never invents data.
        </p>
      )}
    </div>
  )
}
