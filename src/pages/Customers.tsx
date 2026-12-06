import { useMemo, useState, type FormEvent } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import { Users, Plus, Search, Download, Pencil, Trash2, ShieldBan } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { PageHeader, StatusBadge, PersonAvatar, EmptyState } from '@/components/shared'
import { usd, fmtDate, toCSV } from '@/lib/format'
import type { Db } from '@/lib/db'
import type { Customer, CustomerStatus } from '@/lib/types'

const PALETTE = ['#0ea5e9', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#6366f1', '#14b8a6', '#ec4899']

export default function Customers() {
  const { db, mutate } = useOutletContext<Db>()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [tab, setTab] = useState('all')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [form, setForm] = useState({ name: '', email: '', company: '', country: '', status: 'active' as CustomerStatus })
  const [formErr, setFormErr] = useState('')
  const [deleting, setDeleting] = useState<Customer | null>(null)

  const withStats = useMemo(() => {
    const stats = new Map<string, { spent: number; orders: number }>()
    db.orders.forEach((o) => {
      if (o.status !== 'paid') return
      const s = stats.get(o.customerId) ?? { spent: 0, orders: 0 }
      s.spent += o.amount
      s.orders += 1
      stats.set(o.customerId, s)
    })
    return db.customers.map((c) => ({ ...c, ...(stats.get(c.id) ?? { spent: 0, orders: 0 }) }))
  }, [db.customers, db.orders])

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: db.customers.length }
    db.customers.forEach((x) => (c[x.status] = (c[x.status] ?? 0) + 1))
    return c
  }, [db.customers])

  const filtered = withStats.filter((c) => {
    if (tab !== 'all' && c.status !== tab) return false
    const needle = q.trim().toLowerCase()
    if (needle && ![c.name, c.email, c.company, c.country].join(' ').toLowerCase().includes(needle)) return false
    return true
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', email: '', company: '', country: '', status: 'active' })
    setFormErr('')
    setDialogOpen(true)
  }
  const openEdit = (c: Customer) => {
    setEditing(c)
    setForm({ name: c.name, email: c.email, company: c.company, country: c.country, status: c.status })
    setFormErr('')
    setDialogOpen(true)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (form.name.trim().length < 2) return setFormErr('Enter the customer name')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) return setFormErr('Enter a valid email')
    if (!form.company.trim()) return setFormErr('Enter the company')
    setFormErr('')
    if (editing) {
      mutate((d) => ({
        ...d,
        customers: d.customers.map((c) => (c.id === editing.id ? { ...c, ...form, name: form.name.trim(), company: form.company.trim() } : c)),
      }))
      toast.success(`${form.name.trim()} updated`)
    } else {
      const id = `CU-${String(db.customers.length + 1).padStart(3, '0')}`
      mutate((d) => ({
        ...d,
        customers: [...d.customers, { id, ...form, name: form.name.trim(), company: form.company.trim(), joined: new Date().toISOString(), color: PALETTE[d.customers.length % PALETTE.length] }],
      }))
      toast.success(`${form.name.trim()} added to customers`)
    }
    setDialogOpen(false)
  }

  const confirmDelete = () => {
    if (!deleting) return
    mutate((d) => ({ ...d, customers: d.customers.filter((c) => c.id !== deleting.id) }))
    toast.success(`${deleting.name} removed`)
    setDeleting(null)
  }

  const toggleBan = (c: Customer) => {
    const next: CustomerStatus = c.status === 'banned' ? 'active' : 'banned'
    mutate((d) => ({ ...d, customers: d.customers.map((x) => (x.id === c.id ? { ...x, status: next } : x)) }))
    toast.success(next === 'banned' ? `${c.name} banned from checkout` : `${c.name} reinstated`)
  }

  return (
    <div className="animate-in-fade">
      <PageHeader title="Customers" description="Storefront accounts and direct clients with lifetime value.">
        <Button variant="outline" onClick={() => {
          toCSV(filtered.map((c) => ({ ID: c.id, Name: c.name, Email: c.email, Company: c.company, Country: c.country, Status: c.status, Orders: c.orders, 'Lifetime USD': c.spent, Joined: c.joined.slice(0, 10) })), 'playbeat-customers.csv')
          toast.success(`Exported ${filtered.length} rows`)
        }}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Add customer</Button>
      </PageHeader>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2.5 p-4">
          <Tabs value={tab} onValueChange={setTab} className="w-full sm:w-auto">
            <TabsList>
              {['all', 'active', 'inactive', 'banned'].map((s) => (
                <TabsTrigger key={s} value={s} className="capitalize">{s} ({counts[s] ?? 0})</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative w-full sm:ml-auto sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, company…" className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <EmptyState icon={Users} title="No customers found" body="Adjust the status filter or search query." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-[13px]">
                <thead>
                  <tr className="border-b bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-bold">Customer</th>
                    <th className="px-4 py-3 font-bold">Company / Country</th>
                    <th className="px-4 py-3 text-right font-bold">Orders</th>
                    <th className="px-4 py-3 text-right font-bold">Lifetime value</th>
                    <th className="px-4 py-3 font-bold">Joined</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} className="border-b last:border-0 transition-colors hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-3">
                          <PersonAvatar name={c.name} color={c.color} />
                          <span>
                            <span className="block font-bold">{c.name}</span>
                            <span className="block text-[11.5px] text-muted-foreground">{c.email}</span>
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-semibold">{c.company}</span>
                        <span className="block text-[11.5px] text-muted-foreground">{c.country}</span>
                      </td>
                      <td className="tabular px-4 py-3 text-right">{c.orders}</td>
                      <td className="tabular px-4 py-3 text-right font-bold">{usd(c.spent)}</td>
                      <td className="px-4 py-3 text-muted-foreground">{fmtDate(c.joined)}</td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleBan(c)} aria-label={c.status === 'banned' ? `Unban ${c.name}` : `Ban ${c.name}`}>
                            <ShieldBan className={`h-4 w-4 ${c.status === 'banned' ? 'text-destructive' : 'text-muted-foreground'}`} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : 'Add customer'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="c-name">Full name</Label>
                <Input id="c-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-email">Email</Label>
                <Input id="c-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-company">Company</Label>
                <Input id="c-company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-country">Country</Label>
                <Input id="c-country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
              </div>
            </div>
            {formErr && <p className="text-[12.5px] font-semibold text-destructive">{formErr}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save changes' : 'Add customer'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={() => setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the customer account from the console. Their order history is preserved for reporting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete customer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
