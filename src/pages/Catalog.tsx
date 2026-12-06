import { useMemo, useState, type FormEvent } from 'react'
import { useOutletContext, useSearchParams } from 'react-router'
import { Package, Plus, Search, Download, Pencil, Trash2, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { PageHeader, StatusBadge, EmptyState } from '@/components/shared'
import { usd, toCSV, uid } from '@/lib/format'
import { CATEGORIES } from '@/lib/catalog-data'
import type { Db } from '@/lib/db'
import type { Product, Tier, ProductStatus } from '@/lib/types'

const emptyForm = {
  name: '', category: CATEGORIES[0], tier: 'Basic' as Tier,
  price: '540', intlPrice: '1400', delivery: '10–14 Days',
  description: '', features: '', status: 'active' as ProductStatus,
}

export default function Catalog() {
  const { db, mutate } = useOutletContext<Db>()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [category, setCategory] = useState('all')
  const [tier, setTier] = useState('all')
  const [status, setStatus] = useState('all')

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formErr, setFormErr] = useState('')
  const [deleting, setDeleting] = useState<Product | null>(null)

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return db.products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false
      if (tier !== 'all' && p.tier !== tier) return false
      if (status !== 'all' && p.status !== status) return false
      if (needle && ![p.name, p.sku, p.description].join(' ').toLowerCase().includes(needle)) return false
      return true
    })
  }, [db.products, q, category, tier, status])

  const totalListValue = filtered.reduce((s, p) => s + p.price, 0)

  const openCreate = () => {
    setEditing(null)
    setForm({ ...emptyForm, name: '', description: '', features: '' })
    setFormErr('')
    setDialogOpen(true)
  }
  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({
      name: p.name, category: p.category, tier: p.tier,
      price: String(p.price), intlPrice: String(p.intlPrice), delivery: p.delivery,
      description: p.description, features: p.features, status: p.status,
    })
    setFormErr('')
    setDialogOpen(true)
  }

  const save = (e: FormEvent) => {
    e.preventDefault()
    const price = Number(form.price)
    const intlPrice = Number(form.intlPrice)
    if (form.name.trim().length < 4) return setFormErr('Product name must be at least 4 characters')
    if (!Number.isFinite(price) || price <= 0) return setFormErr('List price must be a positive number')
    if (!Number.isFinite(intlPrice) || intlPrice <= 0) return setFormErr('Intl price must be a positive number')
    setFormErr('')
    if (editing) {
      mutate((d) => ({
        ...d,
        products: d.products.map((p) =>
          p.sku === editing.sku
            ? { ...p, name: form.name.trim(), category: form.category, tier: form.tier, price, intlPrice, delivery: form.delivery, description: form.description, features: form.features, status: form.status }
            : p
        ),
      }))
      toast.success(`Updated ${editing.sku}`)
    } else {
      const sku = uid('PB-SVC')
      mutate((d) => ({
        ...d,
        products: [
          { sku, name: form.name.trim(), category: form.category, tier: form.tier, price, intlPrice, delivery: form.delivery, support: '30d defect fix (Basic)', description: form.description, features: form.features, industry: 'Cross-industry', status: form.status, sales: 0, rating: 5 },
          ...d.products,
        ],
      }))
      toast.success(`Created ${sku}`)
    }
    setDialogOpen(false)
  }

  const confirmDelete = () => {
    if (!deleting) return
    mutate((d) => ({ ...d, products: d.products.filter((p) => p.sku !== deleting.sku) }))
    toast.success(`Archived ${deleting.sku} (removed from console)`)
    setDeleting(null)
  }

  return (
    <div className="animate-in-fade">
      <PageHeader title="Service Catalog" description={`${db.products.length} SKUs synced from the live playbeat.digital catalog · list total ${usd(totalListValue)} (filtered view)`}>
        <Button variant="outline" onClick={() => {
          toCSV(
            filtered.map((p) => ({ SKU: p.sku, Product: p.name, Category: p.category, Tier: p.tier, 'List USD': p.price, 'Intl USD': p.intlPrice, Status: p.status, Sales: p.sales })),
            'playbeat-catalog.csv'
          )
          toast.success(`Exported ${filtered.length} rows`)
        }}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> New product</Button>
      </PageHeader>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2.5 p-4">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, SKU, description…" className="pl-9" />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={tier} onValueChange={setTier}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="Tier" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tiers</SelectItem>
              <SelectItem value="Basic">Basic</SelectItem>
              <SelectItem value="Professional">Professional</SelectItem>
              <SelectItem value="Enterprise">Enterprise</SelectItem>
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
          <span className="ml-auto text-[12.5px] font-semibold text-muted-foreground">
            {filtered.length} of {db.products.length} products
          </span>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <EmptyState icon={Package} title="No products match" body="Try widening the search or clearing the filters." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-[13px]">
                <thead>
                  <tr className="border-b bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-bold">Product</th>
                    <th className="px-4 py-3 font-bold">Category</th>
                    <th className="px-4 py-3 font-bold">Tier</th>
                    <th className="px-4 py-3 text-right font-bold">List USD</th>
                    <th className="px-4 py-3 text-right font-bold">Intl USD</th>
                    <th className="px-4 py-3 text-right font-bold">Sales</th>
                    <th className="px-4 py-3 font-bold">Rating</th>
                    <th className="px-4 py-3 font-bold">Status</th>
                    <th className="px-4 py-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.sku} className="border-b last:border-0 transition-colors hover:bg-muted/40">
                      <td className="max-w-[320px] px-4 py-3">
                        <p className="truncate font-bold">{p.name}</p>
                        <p className="text-[11.5px] font-medium text-muted-foreground">{p.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{p.category}</td>
                      <td className="px-4 py-3"><StatusBadge status={p.tier} /></td>
                      <td className="tabular px-4 py-3 text-right font-bold">{usd(p.price)}</td>
                      <td className="tabular px-4 py-3 text-right text-muted-foreground">{usd(p.intlPrice)}</td>
                      <td className="tabular px-4 py-3 text-right">{p.sales}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1 font-semibold">
                          <Star className="h-3.5 w-3.5 fill-warning text-warning" /> {p.rating.toFixed(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}>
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
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.sku}` : 'New catalog product'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-name">Product name</Label>
                <Input id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Premium Corporate Business Website" />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Tier</Label>
                <Select value={form.tier} onValueChange={(v) => setForm({ ...form, tier: v as Tier })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Basic">Basic</SelectItem>
                    <SelectItem value="Professional">Professional</SelectItem>
                    <SelectItem value="Enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-price">Storefront list USD</Label>
                <Input id="p-price" type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-intl">Intl B2B USD</Label>
                <Input id="p-intl" type="number" min="1" value={form.intlPrice} onChange={(e) => setForm({ ...form, intlPrice: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-delivery">Delivery window</Label>
                <Input id="p-delivery" value={form.delivery} onChange={(e) => setForm({ ...form, delivery: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as ProductStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-desc">Business outcome (description)</Label>
                <Input id="p-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="p-feat">Main features</Label>
                <Input id="p-feat" value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="Feature one · Feature two · Feature three" />
              </div>
            </div>
            {formErr && <p className="text-[12.5px] font-semibold text-destructive">{formErr}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editing ? 'Save changes' : 'Create product'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={() => setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {deleting?.sku}?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.name}” will be removed from the console catalog. Historical orders referencing this SKU are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
