import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { Inbox, MailOpen, MailCheck, Archive, Eye } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { PageHeader, StatusBadge, EmptyState } from '@/components/shared'
import { timeAgo } from '@/lib/format'
import type { Db } from '@/lib/db'
import type { InquiryStatus } from '@/lib/types'

export default function Inquiries() {
  const { db, mutate } = useOutletContext<Db>()
  const [tab, setTab] = useState('all')
  const [viewing, setViewing] = useState<string | null>(null)

  const counts: Record<string, number> = { all: db.inquiries.length }
  db.inquiries.forEach((i) => (counts[i.status] = (counts[i.status] ?? 0) + 1))

  const filtered = db.inquiries.filter((i) => tab === 'all' || i.status === tab)
  const current = db.inquiries.find((i) => i.id === viewing) ?? null

  const setStatus = (id: string, status: InquiryStatus) => {
    mutate((d) => ({ ...d, inquiries: d.inquiries.map((i) => (i.id === id ? { ...i, status } : i)) }))
    toast.success(`Inquiry marked as ${status}`)
    setViewing(null)
  }

  return (
    <div className="animate-in-fade">
      <PageHeader title="Inquiries" description="Storefront and contact-form leads awaiting a reply." />

      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList>
          {['all', 'new', 'replied', 'closed'].map((s) => (
            <TabsTrigger key={s} value={s} className="capitalize">{s} ({counts[s] ?? 0})</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <EmptyState icon={Inbox} title="Inbox zero" body="No inquiries match this filter." />
          ) : (
            <ul className="divide-y">
              {filtered.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40 sm:flex-nowrap">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-[13.5px] font-bold">
                      {i.status === 'new' ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /> : null}
                      <span className="truncate">{i.subject}</span>
                    </p>
                    <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                      {i.name} · {i.email}
                    </p>
                  </div>
                  <span className="text-[11.5px] font-medium text-muted-foreground">{timeAgo(i.date)}</span>
                  <StatusBadge status={i.status} />
                  <Button variant="outline" size="sm" className="h-8 text-[12px]" onClick={() => setViewing(i.id)}>
                    <Eye className="mr-1.5 h-3.5 w-3.5" /> Open
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!current} onOpenChange={() => setViewing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="leading-snug">{current?.subject}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2 text-[12.5px]">
              <span className="font-bold">{current?.name} <span className="font-normal text-muted-foreground">&lt;{current?.email}&gt;</span></span>
              <span className="text-muted-foreground">{current ? timeAgo(current.date) : ''}</span>
            </div>
            <p className="rounded-lg border p-3 text-[13.5px] leading-relaxed">{current?.message}</p>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            {current?.status !== 'closed' && (
              <Button variant="outline" onClick={() => current && setStatus(current.id, 'closed')}>
                <Archive className="mr-2 h-4 w-4" /> Close
              </Button>
            )}
            {current?.status === 'new' && (
              <Button variant="outline" onClick={() => current && setStatus(current.id, 'replied')}>
                <MailOpen className="mr-2 h-4 w-4" /> Mark replied
              </Button>
            )}
            <Button onClick={() => {
              toast.success(`Reply composer opened for ${current?.email}`)
              if (current && current.status === 'new') setStatus(current.id, 'replied')
            }}>
              <MailCheck className="mr-2 h-4 w-4" /> Reply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
