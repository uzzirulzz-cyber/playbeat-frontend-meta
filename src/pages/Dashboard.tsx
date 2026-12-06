import { useMemo } from 'react'
import { Link, useOutletContext } from 'react-router'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { DollarSign, ShoppingCart, Users, ReceiptText, ArrowRight } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PageHeader, StatCard, StatusBadge, PersonAvatar, CHART_COLORS, chartGrid, chartTick } from '@/components/shared'
import { usd, num, fmtDateShort } from '@/lib/format'
import type { Db } from '@/lib/db'

const PIE_COLORS = [CHART_COLORS.primary, CHART_COLORS.success, CHART_COLORS.info, CHART_COLORS.warning, CHART_COLORS.violet, CHART_COLORS.pink]

export default function Dashboard() {
  const { db, customerMap, agentMap, productMap, totalRevenue, aov } = useOutletContext<Db>()

  const revenueSeries = useMemo(() => {
    const days: { date: string; revenue: number; orders: number }[] = []
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000)
      days.push({ date: d.toISOString().slice(0, 10), revenue: 0, orders: 0 })
    }
    const idx = new Map(days.map((d, i) => [d.date, i]))
    db.orders.forEach((o) => {
      if (o.status !== 'paid') return
      const i = idx.get(o.date.slice(0, 10))
      if (i !== undefined) {
        days[i].revenue += o.amount
        days[i].orders += 1
      }
    })
    // bucket into 2-day windows for a smoother curve
    const buckets: { label: string; revenue: number; orders: number }[] = []
    for (let i = 0; i < days.length; i += 2) {
      const window = days.slice(i, i + 2)
      buckets.push({
        label: fmtDateShort(window[0].date),
        revenue: window.reduce((s, d) => s + d.revenue, 0),
        orders: window.reduce((s, d) => s + d.orders, 0),
      })
    }
    return buckets
  }, [db.orders])

  const categoryShare = useMemo(() => {
    const m = new Map<string, number>()
    db.orders.forEach((o) => {
      if (o.status !== 'paid') return
      const cat = productMap.get(o.sku)?.category ?? 'Other'
      m.set(cat, (m.get(cat) ?? 0) + o.amount)
    })
    return [...m.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
  }, [db.orders, productMap])

  const monthlyTarget = 60000
  const monthRevenue = useMemo(() => {
    const m = new Date().getMonth()
    return db.orders
      .filter((o) => o.status === 'paid' && new Date(o.date).getMonth() === m)
      .reduce((s, o) => s + o.amount, 0)
  }, [db.orders])
  const earningsPie = [
    { name: 'Collected', value: Math.min(monthRevenue, monthlyTarget) },
    { name: 'Remaining', value: Math.max(monthlyTarget - monthRevenue, 0) },
  ]

  const recentOrders = db.orders.slice(0, 7)
  const timeline = useMemo(
    () =>
      db.agents
        .flatMap((a) => a.activity.map((act) => ({ ...act, agent: a.name })))
        .sort((a, b) => +new Date(b.date) - +new Date(a.date))
        .slice(0, 7),
    [db.agents]
  )

  const activeCustomers = db.customers.filter((c) => c.status === 'active').length

  return (
    <div className="animate-in-fade space-y-4">
      <PageHeader title="Welcome back" description="PlayBeat Digital — live business snapshot across storefront, sales and operations.">
        <Button asChild>
          <Link to="/orders">View all orders <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total revenue" value={usd(totalRevenue, true)} delta={14.2} hint="vs prior 60d" icon={DollarSign} />
        <StatCard label="Orders" value={num(db.orders.length)} delta={6.8} hint="all channels" icon={ShoppingCart} />
        <StatCard label="Active customers" value={num(activeCustomers)} delta={9.4} hint={`of ${db.customers.length} total`} icon={Users} />
        <StatCard label="Avg. order value" value={usd(aov)} delta={-2.1} hint="paid orders" icon={ReceiptText} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Revenue report</CardTitle>
            <span className="text-[12px] font-semibold text-muted-foreground">Last 30 days · paid orders</span>
          </CardHeader>
          <CardContent>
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
                  <YAxis tick={chartTick} tickLine={false} axisLine={false} tickFormatter={(v: number) => `$${v / 1000}k`} width={44} />
                  <Tooltip
                    formatter={(v) => [usd(Number(v)), 'Revenue']}
                    contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke={CHART_COLORS.primary} strokeWidth={2.2} fill="url(#rev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Revenue by category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryShare} dataKey="value" nameKey="name" innerRadius={52} outerRadius={74} paddingAngle={3} strokeWidth={0}>
                    {categoryShare.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => usd(Number(v))} contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="tabular text-[17px] font-extrabold">{usd(categoryShare.reduce((s, c) => s + c.value, 0), true)}</span>
                <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Total</span>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5">
              {categoryShare.slice(0, 5).map((c, i) => (
                <li key={c.name} className="flex items-center gap-2 text-[12.5px]">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="tabular ml-auto font-bold">{usd(c.value, true)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Revenue by region</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={db.regions} layout="vertical" margin={{ top: 0, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke={chartGrid} horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="region" tick={chartTick} tickLine={false} axisLine={false} width={92} />
                  <Tooltip formatter={(v) => [usd(Number(v)), 'Revenue']} contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', background: 'hsl(var(--popover))', fontSize: 12 }} />
                  <Bar dataKey="revenue" fill={CHART_COLORS.primary} radius={[0, 6, 6, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-3 space-y-1.5">
              {db.regions.map((r) => (
                <li key={r.region} className="flex items-center gap-2 text-[12.5px]">
                  <span className="w-[92px] shrink-0 truncate font-medium">{r.region}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary/70" style={{ width: `${r.share}%` }} />
                  </div>
                  <span className="tabular w-9 text-right font-bold">{r.share}%</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Monthly earnings</CardTitle>
            <span className="text-[12px] font-semibold text-muted-foreground">vs ${monthlyTarget / 1000}k target</span>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <div className="relative h-44 w-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={earningsPie} dataKey="value" innerRadius={56} outerRadius={78} paddingAngle={4} strokeWidth={0} startAngle={90} endAngle={-270}>
                    <Cell fill={CHART_COLORS.primary} />
                    <Cell fill="hsl(var(--muted))" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="tabular text-[17px] font-extrabold">{usd(monthRevenue, true)}</span>
                <span className="text-[10.5px] font-semibold text-muted-foreground">this month</span>
              </div>
            </div>
            <p className="mt-2 text-[12.5px] text-muted-foreground">
              <span className="font-bold text-foreground">{Math.round((monthRevenue / monthlyTarget) * 100)}%</span> of monthly target collected via storefront + manual rails
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px] font-extrabold">Sales agent activity</CardTitle>
            <Button asChild variant="ghost" size="sm" className="h-7 text-[12px]">
              <Link to="/sales-agents">All agents</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ol className="relative space-y-4 border-l border-border pl-5">
              {timeline.map((t, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[26.5px] top-1 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" />
                    <div className="flex items-center gap-2">
                      <PersonAvatar name={t.agent} size="sm" />
                      <span className="text-[12.5px] font-bold">{t.agent}</span>
                      <span className="ml-auto text-[11px] font-medium text-muted-foreground">{fmtDateShort(t.date)}</span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{t.note}</p>
                  </li>
              ))}
            </ol>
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
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead>
                <tr className="border-b text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2.5 pr-4 font-bold">Order</th>
                  <th className="pb-2.5 pr-4 font-bold">Customer</th>
                  <th className="pb-2.5 pr-4 font-bold">Product</th>
                  <th className="pb-2.5 pr-4 font-bold">Agent</th>
                  <th className="pb-2.5 pr-4 font-bold">Date</th>
                  <th className="pb-2.5 pr-4 text-right font-bold">Amount</th>
                  <th className="pb-2.5 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => {
                  const c = customerMap.get(o.customerId)
                  const p = productMap.get(o.sku)
                  const a = agentMap.get(o.agentId)
                  return (
                    <tr key={o.id} className="border-b last:border-0 hover:bg-muted/40">
                      <td className="py-3 pr-4 font-bold text-primary">{o.id}</td>
                      <td className="py-3 pr-4">
                        <span className="flex items-center gap-2.5">
                          <PersonAvatar name={c?.name ?? '?'} color={c?.color} size="sm" />
                          <span className="font-semibold">{c?.name}</span>
                        </span>
                      </td>
                      <td className="max-w-[260px] truncate py-3 pr-4 text-muted-foreground">{p?.name ?? o.sku}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{a?.name.split(' ')[0]}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{fmtDateShort(o.date)}</td>
                      <td className="tabular py-3 pr-4 text-right font-bold">{usd(o.amount)}</td>
                      <td className="py-3"><StatusBadge status={o.status} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
