import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Eye, MousePointerClick, Percent, DollarSign } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader, StatCard, CHART_COLORS, chartGrid, chartTick } from '@/components/shared'
import { num } from '@/lib/format'
import type { Db } from '@/lib/db'

type Metric = 'views' | 'clicks' | 'earnings'

export default function Analytics() {
  const { db } = useOutletContext<Db>()
  const [metric, setMetric] = useState<Metric>('views')

  const totals = useMemo(() => {
    const views = db.analytics.reduce((s, a) => s + a.views, 0)
    const clicks = db.analytics.reduce((s, a) => s + a.clicks, 0)
    const earnings = db.analytics.reduce((s, a) => s + a.earnings, 0)
    return { views, clicks, earnings, ctr: views ? (clicks / views) * 100 : 0, rpm: views ? (earnings / views) * 1000 : 0 }
  }, [db.analytics])

  const chartData = db.analytics.map((a) => ({
    label: a.date.slice(5).replace('-', '/'),
    views: a.views,
    clicks: a.clicks,
    earnings: Math.round(a.earnings * 100) / 100,
  }))

  const METRICS: { key: Metric; label: string; color: string; fmt: (v: number) => string }[] = [
    { key: 'views', label: 'Page views', color: CHART_COLORS.primary, fmt: (v) => num(v) },
    { key: 'clicks', label: 'Ad clicks', color: CHART_COLORS.success, fmt: (v) => num(v) },
    { key: 'earnings', label: 'Est. earnings (USD)', color: CHART_COLORS.warning, fmt: (v) => `$${v.toFixed(2)}` },
  ]
  const active = METRICS.find((m) => m.key === metric)!

  return (
    <div className="animate-in-fade">
      <PageHeader title="Analytics" description="Storefront traffic and AdSense monetization, last 30 days." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Page views" value={num(totals.views)} delta={11.6} hint="vs prior 30d" icon={Eye} />
        <StatCard label="Ad clicks" value={num(totals.clicks)} delta={8.2} hint="matched units" icon={MousePointerClick} />
        <StatCard label="Page CTR" value={`${totals.ctr.toFixed(2)}%`} delta={-0.4} hint="industry ~2.5%" icon={Percent} />
        <StatCard label="Est. earnings" value={`$${totals.earnings.toFixed(2)}`} delta={17.9} hint={`RPM $${totals.rpm.toFixed(2)}`} icon={DollarSign} />
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <CardTitle className="text-[15px] font-extrabold">Traffic & monetization</CardTitle>
          <Tabs value={metric} onValueChange={(v) => setMetric(v as Metric)}>
            <TabsList>
              {METRICS.map((m) => (
                <TabsTrigger key={m.key} value={m.key}>{m.label.split(' (')[0]}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="an" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={active.color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={active.color} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={chartGrid} vertical={false} />
                <XAxis dataKey="label" tick={chartTick} tickLine={false} axisLine={false} interval={4} />
                <YAxis tick={chartTick} tickLine={false} axisLine={false} width={48} tickFormatter={(v: number) => (metric === 'earnings' ? `$${v}` : num(v))} />
                <Tooltip formatter={(v) => [active.fmt(Number(v)), active.label]} contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                <Area type="monotone" dataKey={metric} stroke={active.color} strokeWidth={2.2} fill="url(#an)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-[15px] font-extrabold">Top monetized pages</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead>
                <tr className="border-y bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-bold">Page</th>
                  <th className="px-4 py-3 text-right font-bold">Views</th>
                  <th className="px-4 py-3 text-right font-bold">CTR</th>
                  <th className="px-4 py-3 text-right font-bold">Page RPM</th>
                </tr>
              </thead>
              <tbody>
                {db.topPages.map((p) => (
                  <tr key={p.path} className="border-b last:border-0 transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3 font-mono text-[12.5px] font-semibold text-primary">{p.path}</td>
                    <td className="tabular px-4 py-3 text-right">{num(p.views)}</td>
                    <td className="tabular px-4 py-3 text-right">{p.ctr}%</td>
                    <td className="tabular px-4 py-3 text-right font-bold">${p.rpm.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
