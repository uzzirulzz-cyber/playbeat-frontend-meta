import { useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router'
import { FolderKanban, Plus, CalendarDays, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { PageHeader, StatusBadge, PersonAvatar, EmptyState } from '@/components/shared'
import { usd, fmtDate, uid } from '@/lib/format'
import type { Db } from '@/lib/db'
import type { ProjectStatus } from '@/lib/types'

export default function Projects() {
  const { db, mutate } = useOutletContext<Db>()
  const [tab, setTab] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ name: '', client: '', sku: '', status: 'in-progress' as ProjectStatus, due: '', budget: '' })
  const [formErr, setFormErr] = useState('')

  const counts: Record<string, number> = { all: db.projects.length }
  db.projects.forEach((p) => (counts[p.status] = (counts[p.status] ?? 0) + 1))

  const filtered = db.projects.filter((p) => tab === 'all' || p.status === tab)

  const save = (e: FormEvent) => {
    e.preventDefault()
    const budget = Number(form.budget)
    if (form.name.trim().length < 4) return setFormErr('Project name must be at least 4 characters')
    if (!form.client.trim()) return setFormErr('Enter the client name')
    if (!Number.isFinite(budget) || budget <= 0) return setFormErr('Budget must be a positive number')
    setFormErr('')
    mutate((d) => ({
      ...d,
      projects: [
        { id: uid('PRJ'), name: form.name.trim(), client: form.client.trim(), sku: form.sku || d.products[0].sku, progress: 0, status: form.status, due: form.due || new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10), budget, spent: 0, team: [d.agents[0].name] },
        ...d.projects,
      ],
    }))
    toast.success('Project created')
    setDialogOpen(false)
  }

  return (
    <div className="animate-in-fade">
      <PageHeader title="Projects" description="Active delivery work synced from the sales pipeline.">
        <Button onClick={() => { setForm({ name: '', client: '', sku: db.products[0]?.sku ?? '', status: 'in-progress', due: '', budget: '' }); setFormErr(''); setDialogOpen(true) }}>
          <Plus className="mr-2 h-4 w-4" /> New project
        </Button>
      </PageHeader>

      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          {['all', 'in-progress', 'review', 'on-hold', 'completed'].map((s) => (
            <TabsTrigger key={s} value={s} className="capitalize">{s.replace('-', ' ')} ({counts[s] ?? 0})</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {filtered.length === 0 ? (
        <Card><CardContent><EmptyState icon={FolderKanban} title="No projects in this state" /></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <Card key={p.id} className="transition-shadow hover:shadow-md">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[14.5px] font-extrabold" title={p.name}>{p.name}</p>
                    <p className="mt-0.5 text-[12px] font-semibold text-muted-foreground">{p.client}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[12px] font-semibold">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="tabular">{p.progress}%</span>
                  </div>
                  <Progress value={p.progress} className="h-2" />
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5" /> {usd(p.spent)} <span className="font-normal">/ {usd(p.budget)}</span></span>
                  <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> Due {fmtDate(p.due)}</span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-4">
                  <div className="flex -space-x-2">
                    {p.team.map((t) => (
                      <PersonAvatar key={t} name={t} size="sm" />
                    ))}
                  </div>
                  <Button variant="outline" size="sm" className="h-8 text-[12px]" onClick={() => {
                    mutate((d) => ({
                      ...d,
                      projects: d.projects.map((x) =>
                        x.id === p.id ? { ...x, progress: Math.min(100, x.progress + 10) } : x
                      ),
                    }))
                    toast.success(`Progress on ${p.id} advanced to ${Math.min(100, p.progress + 10)}%`)
                  }}>
                    +10% progress
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="pr-name">Project name</Label>
                <Input id="pr-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. E-Commerce Store — Phase 2" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pr-client">Client</Label>
                <Input id="pr-client" value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Catalog SKU</Label>
                <Select value={form.sku} onValueChange={(v) => setForm({ ...form, sku: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{db.products.slice(0, 20).map((p) => <SelectItem key={p.sku} value={p.sku}>{p.sku}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pr-budget">Budget USD</Label>
                <Input id="pr-budget" type="number" min="1" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pr-due">Due date</Label>
                <Input id="pr-due" type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as ProjectStatus })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in-progress">In progress</SelectItem>
                    <SelectItem value="review">Review</SelectItem>
                    <SelectItem value="on-hold">On hold</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {formErr && <p className="text-[12.5px] font-semibold text-destructive">{formErr}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit">Create project</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
