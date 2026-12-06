import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Users, Search, RefreshCw, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader, EmptyState } from '@/components/shared'
import { RealTable } from '@/components/rtable'
import { useData } from '@/lib/data'
import { displayValue, pickField } from '@/lib/api'

export default function Customers() {
  const { snap, refreshing, refresh } = useData()
  const users = snap.users
  const currency = snap.overview?.currency ?? 'PKR'
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [tab, setTab] = useState('all')

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: users.length }
    users.forEach((u) => {
      const s = String(pickField(u, ['status', 'state', 'active']) ?? 'unknown').toLowerCase()
      c[s] = (c[s] ?? 0) + 1
    })
    return c
  }, [users])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return users.filter((u) => {
      if (tab !== 'all') {
        const s = String(pickField(u, ['status', 'state', 'active']) ?? 'unknown').toLowerCase()
        if (s !== tab) return false
      }
      if (needle && !Object.values(u).map((v) => displayValue(v)).join(' ').toLowerCase().includes(needle)) return false
      return true
    })
  }, [users, q, tab])

  return (
    <div className="animate-in-fade">
      <PageHeader title="Customers" description="Registered users live from /api/users.">
        <Button variant="outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2.5 p-4">
          <Tabs value={tab} onValueChange={setTab} className="w-full sm:w-auto">
            <TabsList>
              {['all', ...Object.keys(counts).filter((s) => s !== 'all')].map((s) => (
                <TabsTrigger key={s} value={s} className="capitalize">{s} ({counts[s] ?? 0})</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative w-full sm:ml-auto sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users…" className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          {users.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No users yet"
              body="/api/users returned an empty array — as real customers sign up on the storefront, they appear here with their live data."
            />
          ) : (
            <RealTable
              rows={filtered}
              kind="users"
              currency={currency}
              emptyTitle="No users match"
              emptyBody="Adjust the status filter or search query."
            />
          )}
        </CardContent>
      </Card>

      {users.length === 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-[12.5px] leading-snug text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Manual customer management needs write endpoints on the API (Phase 2). The console never fabricates customer records.
        </p>
      )}
    </div>
  )
}
