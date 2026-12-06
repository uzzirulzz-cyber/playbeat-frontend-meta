import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Inbox, Search, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { PageHeader } from '@/components/shared'
import { RealTable } from '@/components/rtable'
import { useData } from '@/lib/data'
import { displayValue } from '@/lib/api'
import { num } from '@/lib/format'

export default function Inquiries() {
  const { snap, refreshing, refresh } = useData()
  const inquiries = snap.inquiries
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return inquiries
    return inquiries.filter((i) => Object.values(i).map((v) => displayValue(v)).join(' ').toLowerCase().includes(needle))
  }, [inquiries, q])

  return (
    <div className="animate-in-fade">
      <PageHeader title="Inquiries" description="Inbound service leads captured by the storefront (live from /api/inquiries).">
        <Button variant="outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </PageHeader>

      {inquiries.length > 0 && (
        <Card className="mb-4">
          <CardContent className="flex items-center gap-2.5 p-4">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search inquiries…" className="pl-9" />
            </div>
            <span className="ml-auto text-[12.5px] font-semibold text-muted-foreground">{num(filtered.length)} of {num(inquiries.length)}</span>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          <RealTable
            rows={filtered}
            kind="inquiries"
            currency={snap.overview?.currency ?? 'PKR'}
            emptyTitle={inquiries.length === 0 ? 'No inquiries yet' : 'No inquiries match'}
            emptyBody={inquiries.length === 0
              ? 'The storefront has not captured any service inquiries yet — new leads from the contact forms appear here automatically.'
              : 'Try widening the search.'}
          />
        </CardContent>
      </Card>

      <p className="mt-3 flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-[12.5px] leading-snug text-muted-foreground">
        <Inbox className="mt-0.5 h-4 w-4 shrink-0" />
        Inquiry status updates and replies need write endpoints on the API (Phase 2). Until then this list is read-only and mirrors the storefront exactly.
      </p>
    </div>
  )
}
