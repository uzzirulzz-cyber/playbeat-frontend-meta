import { useMemo } from 'react'
import { Link } from 'react-router'
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  DollarSign, ShoppingCart, Users, Package, ArrowRight, Activity,
  BarChart3, Megaphone, ShieldCheck, RefreshCw,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PageHeader, StatCard, EmptyState, CHART_COLORS, chartGrid, chartTick } from '@/components/shared'
import { RealTable } from '@/components/rtable'
import { useData } from '@/lib/data'
import { formatMoney, looksLikeDate, pickField } from '@/lib/api'
import { num, fmtDateShort } from '@/lib/format'

const PIE_COLORS = [CHART_COLORS.primary, CHART_COLORS.warning, CHART_COLORS.success, CHART_COLORS.info, CHART_COLORS.violet, CHART_COLORS.pink]

export default function Dashboard() {
  const { snap, refreshing, refresh } = useData()
  const { overview, orders, analytics, adsense, meta, health } = snap

  const currency = overview?.currency ?? 'PKR'
  const totalRevenue = overview?.totalRevenue ?? 0

  // Revenue series is derived ONLY from real paid orders returned by /api/orders.
  const revenueSeries = useMemo(() => {
    const days: { date: string; revenue: number }[] = []
    for (let i = 29; i >= 0; i--) {
      days.push({ date: new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10), revenue: 0 })
    }
    const idx = new Map(days.map((d) => [d.date, d]))
    let matched = 0
    orders.forEach((o) => {
      const dateV = pickField(o, ['date', 'created_at', 'createdAt', 'created', 'order_date'])
      const amountV = pickField(o, ['amount', 'total', 'total_amount', 'price'])
      const statusV = String(pickField(o, ['status', 'state']) ?? '').toLowerCase()
      if (!looksLikeDate(dateV) || typeof amountV !== 'number') return
      if (statusV && statusV !== 'paid' && statusV !== 'completed') return
      const bucket = idx.get(new Date(dateV as string).toISOString().slice(0, 10))
      if (bucket) {
        bucket.revenue += amountV
        matched++
      }
    })
    if (!matched && totalRevenue === 0) return []
    return days
      .map((d) => ({ label: fmtDateShort(d.date), revenue: Math.round(d.revenue * 100) / 100 }))
      .filter((_, i, arr) => i % 2 === 0 || i === arr.length - 1)
  }, [orders, totalRevenue])

  const stockPie = overview
    ? [
        { name: 'In stock', value: overview.inStock },
        { name: 'Low stock', value: overview.lowStock },
        { name: 'Out of stock', value: overview.outOfStock },
      ].filter((s) => s.value > 0)
    : []

  const pipeline = overview
    ? [
        { name: 'Paid', value: overview.paidOrders },
        { name: 'Pending', value: overview.pendingOrders },
      ]
    : []

  const totalPipeline = pipeline.reduce((s, p) => s + p.value, 0)

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="PlayBeat Digital" description="Live business snapshot — every figure is fetched from api.playbeat.digital. No demo data.">
        <Button variant="outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </Button>
        <Button asChild>
          <Link to="/orders">View all orders <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid revenue"
          value={formatMoney(totalRevenue, currency)}
          hint={overview
            ? `+ ${formatMoney(overview.pendingRevenuePkr ?? 0, 'PKR')} pending verification`
            : 'from /api/overview'}
          icon={DollarSign}
        />
        <StatCard label="Orders" value={num(overview?.totalOrders ?? 0)} hint={overview ? `${overview.paidOrders} paid · ${overview.pendingOrders} pending` : undefined} icon={ShoppingCart} />
        <StatCard label="Users" value={num(overview?.totalUsers ?? 0)} hint="CRM accounts" icon={Users} />
        <StatCard label="Products" value={num(overview?.totalProducts ?? 0)} hint={overview ? `${overview.inStock} in stock · ${overview.outOfStock} out` : undefined} icon={Package} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Revenue report</CardTitle>
            <span className="text-[12px] font-semibold text-muted-foreground">Last 30 days · paid orders</span>
          </CardHeader>
          <CardContent>
            {revenueSeries.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No paid orders in the last 30 days"
                body="This chart is computed from real orders returned by /api/orders. As soon as paid orders exist, revenue appears here."
              />
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.32} />
                        <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={chartGrid} vertical={false} />
                    <XAxis dataKey="label" tick={chartTick} tickLine={false} axisLine={false} interval={2} />
                    <YAxis tick={chartTick} tickLine={false} axisLine={false} width={64} tickFormatter={(v: number) => formatMoney(v, currency)} />
                    <Tooltip
                      formatter={(v) => [formatMoney(Number(v), currency), 'Revenue']}
                      contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }}
                    />
                    <Area type="monotone" dataKey="revenue" stroke={CHART_COLORS.primary} strokeWidth={2.2} fill="url(#rev)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Inventory health</CardTitle>
            <span className="text-[12px] font-semibold text-muted-foreground">from /api/overview</span>
          </CardHeader>
          <CardContent>
            {stockPie.length === 0 ? (
              <EmptyState icon={Package} title="No stock data" body="/api/overview returned no inventory figures yet." />
            ) : (
              <>
                <div className="relative h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={stockPie} dataKey="value" nameKey="name" innerRadius={52} outerRadius={74} paddingAngle={3} strokeWidth={0}>
                        {stockPie.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="tabular text-[17px] font-extrabold">{num(overview?.totalProducts ?? 0)}</span>
                    <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Products</span>
                  </div>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {stockPie.map((s, i) => (
                    <li key={s.name} className="flex items-center gap-2 text-[12.5px]">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="truncate font-medium">{s.name}</span>
                      <span className="tabular ml-auto font-bold">{num(s.value)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-[15px] font-extrabold">Recent orders</CardTitle>
          <Button asChild variant="ghost" size="sm" className="h-7 text-[12px]">
            <Link to="/orders">View all <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0 pb-1">
          <RealTable
            rows={orders.slice(0, 7)}
            kind="orders"
            currency={currency}
            emptyTitle="No orders yet"
            emptyBody="/api/orders returned an empty array — the table fills up with real orders as they come in."
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Order pipeline</CardTitle>
            <span className="text-[12px] font-semibold text-muted-foreground">paid vs pending</span>
          </CardHeader>
          <CardContent>
            {totalPipeline === 0 ? (
              <EmptyState icon={ShoppingCart} title="No orders yet" body="Counts appear once orders exist." />
            ) : (
              <>
                <div className="relative h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pipeline} dataKey="value" nameKey="name" innerRadius={46} outerRadius={66} paddingAngle={4} strokeWidth={0} startAngle={90} endAngle={-270}>
                        <Cell fill={CHART_COLORS.success} />
                        <Cell fill={CHART_COLORS.warning} />
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="tabular text-[17px] font-extrabold">{num(totalPipeline)}</span>
                    <span className="text-[10.5px] font-semibold text-muted-foreground">total</span>
                  </div>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {pipeline.map((p) => (
                    <li key={p.name} className="flex items-center gap-2 text-[12.5px]">
                      <span className={`h-2.5 w-2.5 rounded-sm ${p.name === 'Paid' ? 'bg-[hsl(142_65%_42%)]' : 'bg-[hsl(38_92%_50%)]'}`} />
                      <span className="font-medium">{p.name}</span>
                      <span className="tabular ml-auto font-bold">{num(p.value)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">API status</CardTitle>
            <span className="text-[12px] font-semibold text-muted-foreground">playbeat-admin-api</span>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2.5">
              <span className={`h-2.5 w-2.5 rounded-full ${health?.ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
              <span className="text-[13.5px] font-bold">{health?.ok ? 'All endpoints healthy' : 'API unreachable'}</span>
            </div>
            <ul className="mt-3 space-y-1 text-[12.5px] text-muted-foreground">
              {(health?.endpoints ?? []).map((e) => (
                <li key={e} className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> <span className="font-mono">{e}</span>
                </li>
              ))}
            </ul>
            {snap.fetchedAt && (
              <p className="mt-3 text-[11.5px] text-muted-foreground">Last refresh {new Date(snap.fetchedAt).toLocaleTimeString()}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Integrations</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-[13px] font-bold">
                    Google Analytics 4 — {analytics?.connected ? 'Connected' : 'Not connected'}
                  </p>
                  <p className="text-[12px] leading-snug text-muted-foreground">{analytics?.reason ?? 'No data from /api/analytics/summary.'}</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-[13px] font-bold">
                    AdSense — {adsense?.connected ? 'Connected' : 'Not connected'}
                  </p>
                  <p className="text-[12px] leading-snug text-muted-foreground">{adsense?.reason ?? 'No data from /api/adsense/summary.'}</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Activity className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-[13px] font-bold">
                    Meta (Facebook) — {meta?.connected ? 'Connected' : 'Not connected'}
                  </p>
                  <p className="text-[12px] leading-snug text-muted-foreground">
                    {meta?.connected && meta.page
                      ? `${meta.page.name} · ${meta.followers ?? '?'} followers${meta.insights ? ` · ${meta.insights.views ?? 0} views / ${meta.insights.engagements ?? 0} engagements (28d)` : ''}`
                      : (meta?.reason ?? 'No data from /api/meta/summary.')}
                  </p>
                </div>
              </li>
            </ul>
            <p className="mt-4 rounded-md bg-muted/60 p-2.5 text-[11.5px] leading-snug text-muted-foreground">
              Real-only policy: until these integrations are configured server-side, the console shows “Not connected” instead of estimated numbers.
            </p>
            <div className="mt-3">
              <Button asChild variant="ghost" size="sm" className="h-7 text-[12px]">
                <Link to="/analytics">Open Analytics <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  )
}
