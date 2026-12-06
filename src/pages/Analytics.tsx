import { RefreshCw, BarChart3, Megaphone, ShieldCheck, ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PageHeader, StatCard, EmptyState } from '@/components/shared'
import { useData } from '@/lib/data'
import { num } from '@/lib/format'

export default function Analytics() {
  const { snap, refreshing, refresh } = useData()
  const { analytics, adsense, orders, overview } = snap

  return (
    <div className="animate-in-fade">
      <PageHeader title="Analytics" description="Traffic and monetization integrations — real server-side status only.">
        <Button variant="outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="GA4 status"
          value={analytics?.connected ? 'Connected' : 'Not connected'}
          hint={analytics?.connected ? '/api/analytics/summary' : 'configure GA4 on the worker'}
          icon={BarChart3}
        />
        <StatCard
          label="AdSense status"
          value={adsense?.connected ? 'Connected' : 'Not connected'}
          hint={adsense?.connected ? '/api/adsense/summary' : 'configure AdSense on the worker'}
          icon={Megaphone}
        />
        <StatCard label="Storefront orders" value={num(overview?.totalOrders ?? 0)} hint="from /api/overview" icon={ShieldCheck} />
        <StatCard label="Users" value={num(overview?.totalUsers ?? 0)} hint="registered" icon={ShieldCheck} />
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-[15px] font-extrabold">Traffic & monetization</CardTitle>
          <Button asChild variant="ghost" size="sm" className="h-7 text-[12px]">
            <Link to="/orders">Storefront orders <ArrowRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </CardHeader>
        <CardContent>
          {analytics?.connected ? (
            <EmptyState icon={BarChart3} title="GA4 connected" body="Charts render from /api/analytics/summary once the server reports data." />
          ) : (
            <EmptyState
              icon={BarChart3}
              title="Not connected — real-only policy"
              body={analytics?.reason ?? 'The worker reports GA4 as not configured. Until credentials are set server-side, this console will never display estimated or demo analytics.'}
            />
          )}
        </CardContent>
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px] font-extrabold">Google Analytics 4</CardTitle>
          </CardHeader>
          <CardContent className="text-[13px]">
            <ul className="space-y-1.5 text-muted-foreground">
              <li><span className="font-bold text-foreground">connected:</span> {String(analytics?.connected ?? false)}</li>
              <li><span className="font-bold text-foreground">users:</span> {analytics?.users ?? '—'}</li>
              <li><span className="font-bold text-foreground">sessions:</span> {analytics?.sessions ?? '—'}</li>
              <li><span className="font-bold text-foreground">pageviews:</span> {analytics?.pageviews ?? '—'}</li>
              <li><span className="font-bold text-foreground">reason:</span> {analytics?.reason ?? '—'}</li>
            </ul>
            <p className="mt-3 text-[11.5px] text-muted-foreground">Raw response from /api/analytics/summary</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-[15px] font-extrabold">AdSense</CardTitle>
          </CardHeader>
          <CardContent className="text-[13px]">
            <ul className="space-y-1.5 text-muted-foreground">
              <li><span className="font-bold text-foreground">connected:</span> {String(adsense?.connected ?? false)}</li>
              <li><span className="font-bold text-foreground">estimatedEarnings:</span> {adsense?.estimatedEarnings ?? '—'}</li>
              <li><span className="font-bold text-foreground">impressions:</span> {adsense?.impressions ?? '—'}</li>
              <li><span className="font-bold text-foreground">clicks:</span> {adsense?.clicks ?? '—'}</li>
              <li><span className="font-bold text-foreground">ctr:</span> {adsense?.ctr ?? '—'}</li>
              <li><span className="font-bold text-foreground">reason:</span> {adsense?.reason ?? '—'}</li>
            </ul>
            <p className="mt-3 text-[11.5px] text-muted-foreground">Raw response from /api/adsense/summary</p>
          </CardContent>
        </Card>
      </div>

      {orders.length === 0 && (
        <p className="mt-4 rounded-lg border bg-muted/40 p-3 text-[12.5px] leading-snug text-muted-foreground">
          When GA4 and AdSense are configured on the worker (GA4_PROPERTY_ID + service account, AdSense secrets), this page automatically switches from “Not connected” to live charts — fed only by the real API responses.
        </p>
      )}
    </div>
  )
}
