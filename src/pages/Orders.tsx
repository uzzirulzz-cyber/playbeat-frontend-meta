import { useMemo, useState, type FormEvent } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import { ShoppingCart, Plus, Search, Download, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Pagination, PaginationContent, PaginationItem,
} from '@/components/ui/pagination'
import { PageHeader, StatusBadge, PersonAvatar, EmptyState } from '@/components/shared'
import { usd, fmtDate, toCSV } from '@/lib/format'
import type { Db } from '@/lib/db'
import type { OrderStatus, OrderChannel } from '@/lib/types'

const PAGE_SIZE = 12

export default function Orders() {
  const { db, mutate, customerMap, productMap, agentMap } = useOutletContext<Db>()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [tab, setTab] = useState('all')
  const [channel, setChannel] = useState('all')
  const [page, setPage] = useState(1)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState({ customerId: '', sku: '', amount: '', status: 'pending' as OrderStatus, channel: 'storefront' as OrderChannel, agentId: '' })
  const [formErr, setFormErr] = useState('')

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: db.orders.length }
    db.orders.forEach((o) => (c[o.status] = (c[o.status] ?? 0) + 1))
    return c
  }, [db.orders])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return db.orders.filter((o) => {
      if (tab !== 'all' && o.status !== tab) return false
      if (channel !== 'all' && o.channel !== channel) return false
      if (needle) {
        const c = customerMap.get(o.customerId)
        const hay = [o.id, o.sku, c?.name ?? '', c?.email ?? '', productMap.get(o.sku)?.name ?? ''].join(' ').toLowerCase()
        if (!hay.includes(needle)) return false
      }
      return true
    })
  }, [db.orders, q, tab, channel, customerMap, productMap])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const curPage = Math.min(page, pages)
  const rows = filtered.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE)

  const openCreate = () => {
    setEditing(null)
    setForm({ customerId: db.customers[0]?.id ?? '', sku: db.products[0]?.sku ?? '', amount: String(db.products[0]?.price ?? ''), status: 'pending', channel: 'manual', agentId: db.agents[0]?.id ?? '' })
    setFormErr('')
    setDialogOpen(true)
  }
  const openEdit = (orderId: string) => {
    const o = db.orders.find((x) => x.id === orderId)
    if (!o) return
    setEditing(orderId)
    setForm({ customerId: o.customerId, sku: o.sku, amount: String(o.amount), status: o.status, channel: o.channel, agentId: o.agentId })
    setFormErr('')
    setDialogOpen(true)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!form.customerId) return setFormErr('Pick a customer')
    if (!form.sku) return setFormErr('Pick a product')
    if (!Number.isFinite(amount) || amount <= 0) return setFormErr('Amount must be a positive number')
    setFormErr('')
    if (editing) {
      mutate((d) => ({
        ...d,
        orders: d.orders.map((o) => (o.id === editing ? { ...o, customerId: form.customerId, sku: form.sku, amount, status: form.status, channel: form.channel, agentId: form.agentId } : o)),
      }))
      toast.success(`Order ${editing} updated`)
    } else {
      mutate((d) => ({
        ...d,
        orders: [
          { id: `PB-2026-${Math.max(...d.orders.map((o) => Number(o.id.split('-').pop())), 4000) + 1}`, customerId: form.customerId, sku: form.sku, amount, status: form.status, channel: form.channel, date: new Date().toISOString(), agentId: form.agentId },
          ...d.orders,
        ],
      }))
      toast.success('Order created')
    }
    setDialogOpen(false)
  }

  return (
    <div className="animate-in-fade">
      <PageHeader title="Orders" description="All sales across storefront, manual rails and direct deals.">
        <Button variant="outline" onClick={() => {
          toCSV(filtered.map((o) => {
            const c = customerMap.get(o.customerId)
            return { Order: o.id, Customer: c?.name ?? '', Product: productMap.get(o.sku)?.name ?? o.sku, Amount: o.amount, Status: o.status, Channel: o.channel, Date: o.date.slice(0, 10) }
          }), 'playbeat-orders.csv')
          toast.success(`Exported ${filtered.length} rows`)
        }}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> New order</Button>
      </PageHeader>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2.5 p-4">
          <Tabs value={tab} onValueChange={(v) => { setTab(v); setPage(1) }} className="w-full sm:w-auto">
            <TabsList>
              {['all', 'paid', 'pending', 'cancelled', 'refunded'].map((s) => (
                <TabsTrigger key={s} value={s} className="capitalize">
                  {s === 'all' ? `All (${counts.all ?? 0})` : `${s} (${counts[s] ?? 0})`}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative w-full sm:ml-auto sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search order, customer, SKU…" className="pl-9" />
          </div>
          <Select value={channel} onValueChange={(v) => { setChannel(v); setPage(1) }}>
            <SelectTrigger className="w-full sm:w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All channels</SelectItem>
              <SelectItem value="storefront">Storefront</SelectItem>
              <SelectItem value="manual">Manual rail</SelectItem>
              <SelectItem value="direct">Direct deal</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <EmptyState icon={ShoppingCart} title="No orders found" body="Adjust the status filter or search query." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-[13px]">
                <thead>
                  <tr className="border-b bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-bold">Order</th>
                    <th className="px-4 py-3 font-bold">Customer</th>
                    <th className="px-4 py-3 font-bold">Product</th>
                    <th className="px-4 py-3 font-bold">Channel</th>
                    <th className="px-4 py-3 font-bold">Agent</th>
                    <th className="px-4 py-3 font-bold">Date</th>
                    <th className="px-4 py-3 text-right font-bold">Amount</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 text-right font-bold">Edit</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => {
                    const c = customerMap.get(o.customerId)
                    const p = productMap.get(o.sku)
                    const a = agentMap.get(o.agentId)
                    return (
                      <tr key={o.id} className="border-b last:border-0 transition-colors hover:bg-muted/40">
                        <td className="px-4 py-3 font-bold text-primary">{o.id}</td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-2.5">
                            <PersonAvatar name={c?.name ?? '?'} color={c?.color} size="sm" />
                            <span>
                              <span className="block font-semibold">{c?.name}</span>
                              <span className="block text-[11px] text-muted-foreground">{c?.company}</span>
                            </span>
                          </span>
                        </td>
                        <td className="max-w-[240px] truncate px-4 py-3 text-muted-foreground" title={p?.name}>{p?.name ?? o.sku}</td>
                        <td className="px-4 py-3 capitalize text-muted-foreground">{o.channel}</td>
                        <td className="px-4 py-3 text-muted-foreground">{a?.name.split(' ')[0]}</td>
                        <td className="px-4 py-3 text-muted-foreground">{fmtDate(o.date)}</td>
                        <td className="tabular px-4 py-3 text-right font-bold">{usd(o.amount)}</td>
                        <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(o.id)} aria-label={`Edit ${o.id}`}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {pages > 1 && (
        <Pagination className="mt-4">
          <PaginationContent>
            <PaginationItem>
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={curPage === 1}
                className="inline-flex h-9 items-center gap-1 rounded-md px-3 text-[13px] font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40">
                Previous
              </button>
            </PaginationItem>
            {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - curPage) <= 1).map((n, i, arr) => (
              <PaginationItem key={n}>
                {i > 0 && arr[i - 1] !== n - 1 ? (
                  <span className="px-2 text-muted-foreground">…</span>
                ) : null}
                <button type="button" onClick={() => setPage(n)} aria-current={n === curPage ? 'page' : undefined}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-md text-[13px] font-medium transition-colors hover:bg-muted ${n === curPage ? 'bg-primary text-primary-foreground hover:bg-primary' : ''}`}>
                  {n}
                </button>
              </PaginationItem>
            ))}
            <PaginationItem>
              <button type="button" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={curPage === pages}
                className="inline-flex h-9 items-center gap-1 rounded-md px-3 text-[13px] font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40">
                Next
              </button>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing}` : 'New order'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Customer</Label>
                <Select value={form.customerId} onValueChange={(v) => setForm({ ...form, customerId: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{db.customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} — {c.company}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Product</Label>
                <Select value={form.sku} onValueChange={(v) => {
                  const p = productMap.get(v)
                  setForm({ ...form, sku: v, amount: String(p?.price ?? form.amount) })
                }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{db.products.map((p) => <SelectItem key={p.sku} value={p.sku}>{p.name} ({usd(p.price)})</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="o-amount">Amount USD</Label>
                <Input id="o-amount" type="number" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as OrderStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="refunded">Refunded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Channel</Label>
                <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v as OrderChannel })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="storefront">Storefront</SelectItem>
                    <SelectItem value="manual">Manual rail</SelectItem>
                    <SelectItem value="direct">Direct deal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Owner agent</Label>
                <Select value={form.agentId} onValueChange={(v) => setForm({ ...form, agentId: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{db.agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {formErr && <p className="text-[12.5px] font-semibold text-destructive">{formErr}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save changes' : 'Create order'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
