import { RefreshCw, Server, ShieldCheck, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/shared'
import { useData } from '@/lib/data'
import { API_BASE, ENDPOINTS } from '@/lib/api'
import { cn } from '@/lib/utils'

export default function Settings() {
  const { snap, refreshing, refresh } = useData()

  return (
    <div className="animate-in-fade">
      <PageHeader
        title="Settings"
        description="API connection and system status — the only configuration this console needs."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <Server className="h-4 w-4" /> API connection
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[13px]">
            <p className="font-mono text-[12.5px] font-bold text-primary">{API_BASE}</p>
            <p className="mt-2 leading-snug text-muted-foreground">
              playbeat-admin-api · Cloudflare Worker · custom domain api.playbeat.digital
            </p>
            <p className="mt-3 flex items-center gap-2 text-[12.5px] font-semibold">
              <span className={cn('h-2 w-2 rounded-full', snap.health?.ok ? 'bg-emerald-500' : 'bg-red-500')} />
              {snap.health?.ok ? 'Healthy' : 'Unreachable'}
              {snap.overview?.source ? <span className="font-normal text-muted-foreground">· {snap.overview.source}</span> : null}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <ShieldCheck className="h-4 w-4" /> Endpoint status
            </CardTitle>
            <Button variant="outline" size="sm" className="h-8 text-[12px]" onClick={refresh} disabled={refreshing}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Probe all endpoints
            </Button>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {ENDPOINTS.map((e) => {
                const hasError = !!snap.errors[e.key]
                const ok = !hasError
                return (
                  <li key={e.key} className="flex items-center gap-3 py-2.5">
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', ok ? 'bg-emerald-500' : 'bg-red-500')} />
                    <span className="text-[13px] font-bold">{e.label}</span>
                    <span className="font-mono text-[12px] text-muted-foreground">{e.path}</span>
                    {hasError ? (
                      <Badge variant="destructive" className="ml-auto text-[10px]">{snap.errors[e.key]}</Badge>
                    ) : (
                      <Badge variant="secondary" className="ml-auto text-[10px]">OK</Badge>
                    )}
                  </li>
                )
              })}
            </ul>
            {snap.fetchedAt && (
              <p className="mt-3 text-[11.5px] text-muted-foreground">
                Last probed {new Date(snap.fetchedAt).toLocaleString()} · cache: disabled on every request
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
            <Zap className="h-4 w-4" /> Data policy
          </CardTitle>
        </CardHeader>
        <CardContent className="text-[13px] leading-relaxed text-muted-foreground">
          This console stores no business data locally. All lists, KPIs and charts are rendered from the API responses above with <code className="rounded bg-muted px-1 font-mono text-[11.5px]">cache: 'no-store'</code>; nothing is cached in localStorage. When an endpoint fails, the affected card shows the error instead of stale or made-up numbers.
          <div className="mt-3">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-[12px]"
              onClick={() => {
                refresh()
                toast.success('Re-probing all endpoints')
              }}
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Re-fetch everything now
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
