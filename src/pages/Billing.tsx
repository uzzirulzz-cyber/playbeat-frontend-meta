import { useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router'
import { CreditCard, Plus, Star, Download, Landmark } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { PageHeader, StatusBadge } from '@/components/shared'
import { usd, fmtDate, toCSV } from '@/lib/format'
import type { Db } from '@/lib/db'
import type { InvoiceStatus } from '@/lib/types'

export default function Billing() {
  const { db, mutate } = useOutletContext<Db>()
  const [tab, setTab] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ customer: '', amount: '', status: 'pending' as InvoiceStatus })
  const [formErr, setFormErr] = useState('')

  const counts: Record<string, number> = { all: db.invoices.length }
  db.invoices.forEach((i) => (counts[i.status] = (counts[i.status] ?? 0) + 1))
  const filtered = db.invoices.filter((i) => tab === 'all' || i.status === tab)

  const totalOut = db.invoices.filter((i) => i.status === 'overdue').reduce((s, i) => s + i.amount, 0)

  const setPrimary = (id: string) => {
    mutate((d) => ({ ...d, paymentMethods: d.paymentMethods.map((m) => ({ ...m, primary: m.id === id })) }))
    toast.success('Primary payment method updated')
  }

  const saveInvoice = (e: FormEvent) => {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!form.customer.trim()) return setFormErr('Enter the customer')
    if (!Number.isFinite(amount) || amount <= 0) return setFormErr('Amount must be positive')
    setFormErr('')
    mutate((d) => ({
      ...d,
      invoices: [
        { id: `INV-2026-${Math.max(...d.invoices.map((i) => Number(i.id.split('-').pop())), 100) + 1}`, customer: form.customer.trim(), amount, status: form.status, issued: new Date().toISOString(), due: new Date(Date.now() + 14 * 86400_000).toISOString() },
        ...d.invoices,
      ],
    }))
    toast.success('Invoice issued')
    setDialogOpen(false)
  }

  const markPaid = (id: string) => {
    mutate((d) => ({ ...d, invoices: d.invoices.map((i) => (i.id === id ? { ...i, status: 'paid' } : i)) }))
    toast.success(`${id} marked as paid`)
  }

  return (
    <div className="animate-in-fade">
      <PageHeader title="Billing & Payments" description="Payout methods on file and the receivables ledger.">
        <Button variant="outline" onClick={() => {
          toCSV(filtered.map((i) => ({ Invoice: i.id, Customer: i.customer, Amount: i.amount, Status: i.status, Issued: i.issued.slice(0, 10), Due: i.due.slice(0, 10) })), 'playbeat-invoices.csv')
          toast.success(`Exported ${filtered.length} rows`)
        }}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
        <Button onClick={() => { setForm({ customer: '', amount: '', status: 'pending' }); setFormErr(''); setDialogOpen(true) }}>
          <Plus className="mr-2 h-4 w-4" /> New invoice
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {db.paymentMethods.map((m) => (
          <Card key={m.id} className={m.primary ? 'border-primary/50 ring-1 ring-primary/30' : ''}>
            <CardContent className="flex items-start justify-between p-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-primary/10 p-2 text-primary">
                    {m.brand === 'PayPal' ? <Landmark className="h-5 w-5" /> : <CreditCard className="h-5 w-5" />}
                  </span>
                  <div>
                    <p className="text-[14px] font-extrabold">{m.brand}</p>
                    <p className="text-[12px] font-medium text-muted-foreground">
                      {m.brand === 'PayPal' ? m.last4 : `•••• ${m.last4}`}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-[12px] text-muted-foreground">{m.holder} · Exp {m.exp}</p>
              </div>
              {m.primary ? (
                <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[11px] font-bold text-primary">
                  <Star className="h-3 w-3 fill-current" /> Primary
                </span>
              ) : (
                <Button variant="outline" size="sm" className="h-8 text-[12px]" onClick={() => setPrimary(m.id)}>
                  Set primary
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0 pb-3">
          <CardTitle className="text-[15px] font-extrabold">Invoices</CardTitle>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              {['all', 'paid', 'pending', 'overdue'].map((s) => (
                <TabsTrigger key={s} value={s} className="capitalize">{s} ({counts[s] ?? 0})</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {totalOut > 0 && (
            <span className="text-[12.5px] font-semibold text-muted-foreground">
              Overdue exposure: <span className="font-extrabold text-destructive">{usd(totalOut)}</span>
            </span>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead>
                <tr className="border-y bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-bold">Invoice</th>
                  <th className="px-4 py-3 font-bold">Customer</th>
                  <th className="px-4 py-3 font-bold">Issued</th>
                  <th className="px-4 py-3 font-bold">Due</th>
                  <th className="px-4 py-3 text-right font-bold">Amount</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => (
                  <tr key={inv.id} className="border-b last:border-0 transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3 font-bold text-primary">{inv.id}</td>
                    <td className="px-4 py-3 font-semibold">{inv.customer}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(inv.issued)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtDate(inv.due)}</td>
                    <td className="tabular px-4 py-3 text-right font-bold">{usd(inv.amount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {inv.status !== 'paid' ? (
                        <Button variant="ghost" size="sm" className="h-8 text-[12px] font-bold text-primary" onClick={() => markPaid(inv.id)}>
                          Mark paid
                        </Button>
                      ) : (
                        <span className="text-[11.5px] font-medium text-muted-foreground">Settled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New invoice</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveInvoice} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="inv-customer">Customer</Label>
              <Input id="inv-customer" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} placeholder="Company or client name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="inv-amount">Amount USD</Label>
                <Input id="inv-amount" type="number" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-[13px]"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as InvoiceStatus })}
                >
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>
            </div>
            {formErr && <p className="text-[12.5px] font-semibold text-destructive">{formErr}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">Issue invoice</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
