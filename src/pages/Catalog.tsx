import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Search, RefreshCw, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { PageHeader } from '@/components/shared'
import { RealTable } from '@/components/rtable'
import { useData } from '@/lib/data'
import { displayValue, pickField } from '@/lib/api'
import { formatMoney } from '@/lib/api'
import { num } from '@/lib/format'

export default function Catalog() {
  const { snap, refreshing, refresh } = useData()
  const products = snap.products
  const productsTotal = snap.productsTotal ?? products.length
  const currency = snap.overview?.currency ?? 'PKR'
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [category, setCategory] = useState('all')

  const categories = useMemo(() => {
    const set = new Set<string>()
    products.forEach((p) => {
      const c = pickField(p, ['category', 'type', 'group'])
      if (c !== undefined) set.add(displayValue(c))
    })
    return [...set].sort()
  }, [products])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return products.filter((p) => {
      if (category !== 'all' && displayValue(pickField(p, ['category', 'type', 'group'])) !== category) return false
      if (needle && !Object.values(p).map((v) => displayValue(v)).join(' ').toLowerCase().includes(needle)) return false
      return true
    })
  }, [products, q, category])

  const priceKey = products.length
    ? (['price', 'list_price', 'amount', 'total'].find((k) => products.some((p) => typeof p[k] === 'number')))
    : undefined
  const totalListValue = priceKey
    ? filtered.reduce((s, p) => s + Number(p[priceKey] ?? 0), 0)
    : 0

  return (
    <div className="animate-in-fade">
      <PageHeader
        title="Service Catalog"
        description={`${num(productsTotal)} products live from the storefront catalog · showing ${num(products.length)}${priceKey ? ` · list total ${formatMoney(totalListValue, currency)} (filtered view)` : ''}`}
      >
        <Button variant="outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </PageHeader>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2.5 p-4">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="pl-9" />
          </div>
          {categories.length > 0 && (
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <span className="ml-auto text-[12.5px] font-semibold text-muted-foreground">
            {num(filtered.length)} of {num(productsTotal)} products{snap.productsNote ? ` · ${snap.productsNote}` : ''}
          </span>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          <RealTable
            rows={filtered}
            kind="products"
            currency={currency}
            emptyTitle={products.length === 0 ? 'No products yet' : 'No products match'}
            emptyBody={products.length === 0
              ? '/api/products returned an empty array — the real store catalog is empty right now, so nothing is invented here.'
              : 'Try widening the search or clearing the filters.'}
          />
        </CardContent>
      </Card>

      {products.length === 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-[12.5px] leading-snug text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Catalog management (add/edit/archive) needs write endpoints on the API (Phase 2). Until then the catalog is read-only and mirrors exactly what the API returns.
        </p>
      )}
    </div>
  )
}
