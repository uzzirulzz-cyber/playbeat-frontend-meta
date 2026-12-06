import { CreditCard, RefreshCw, Webhook, ShieldAlert } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { PageHeader, StatCard } from '@/components/shared'
import { RealTable } from '@/components/rtable'
import { useData } from '@/lib/data'
import { formatMoney } from '@/lib/api'
import { num } from '@/lib/format'

export default function Billing() {
  const { snap, refreshing, refresh } = useData()
  const { overview, orders } = snap
  const currency = overview?.currency ?? 'PKR'

  return (
    <div className="animate-in-fade">
      <PageHeader title="Billing & Payments" description="Real payment state derived from /api/overview and /api/orders.">
        <Button variant="outline" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Collected" value={formatMoney(overview?.totalRevenue ?? 0, currency)} hint="paid orders only" icon={CreditCard} />
        <StatCard label="Paid orders" value={num(overview?.paidOrders ?? 0)} hint="settled" icon={CreditCard} />
        <StatCard label="Pending orders" value={num(overview?.pendingOrders ?? 0)} hint="awaiting payment" icon={CreditCard} />
        <StatCard label="Total orders" value={num(overview?.totalOrders ?? 0)} hint="all states" icon={CreditCard} />
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-[15px] font-extrabold">Payment records</CardTitle>
          <span className="text-[12px] font-semibold text-muted-foreground">gateway fields from /api/orders</span>
        </CardHeader>
        <CardContent className="p-0">
          <RealTable
            rows={orders}
            kind="orders"
            currency={currency}
            emptyTitle="No payment records yet"
            emptyBody="When real orders with gateway information exist (Stripe / JazzCash / Easypaisa), they appear here. The console never fabricates transactions."
          />
        </CardContent>
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <Webhook className="h-4 w-4" /> Payment webhook
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[13px] text-muted-foreground">
            <p className="font-mono text-[12.5px] font-bold text-foreground">POST /api/payments/webhook</p>
            <p className="mt-2 leading-snug">
              The API exposes a webhook endpoint for payment providers. Per the worker’s own response, signature verification must be added before orders are auto-marked as paid — connect Stripe / JazzCash / Easypaisa webhooks only after that is in place.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <ShieldAlert className="h-4 w-4" /> Reconciliation policy
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[13px] text-muted-foreground">
            <p className="leading-snug">
              Every collected amount on this page is computed from orders the API actually returned. There are no invented invoices, payment methods or balances — issuing invoices from the console requires invoicing endpoints (Phase 2).
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
