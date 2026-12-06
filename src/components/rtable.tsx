/**
 * Schema-flexible table for real API rows.
 * The Phase-1 API returns plain arrays whose item shape may evolve;
 * columns are derived from the data itself, with a preferred ordering.
 */
import { useMemo } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { EmptyState, StatusBadge } from '@/components/shared'
import {
  displayValue, formatMoney, isDateKey, isMoneyKey, isStatusKey, looksLikeDate,
  type Row,
} from '@/lib/api'
import { fmtDate, toCSV } from '@/lib/format'

export interface Column {
  key: string
  label: string
  kind: 'money' | 'date' | 'status' | 'text'
}

const PREFERRED: Record<string, string[]> = {
  orders: ['orderNumber', 'customerName', 'customerEmail', 'total', 'currency', 'paymentStatus', 'fulfillmentStatus', 'paymentMethod', 'itemsSummary', 'status', 'createdAt', 'source'],
  products: ['sku', 'name', 'category', 'platform', 'region', 'price', 'priceUsd', 'discountPercent', 'stock', 'stockStatus', 'deliveryType'],
  users: ['name', 'email', 'role', 'title', 'phone', 'active', 'availability', 'lastLogin', 'createdAt'],
  inquiries: ['id', 'serviceName', 'customerName', 'customerEmail', 'customerPhone', 'companyName', 'status', 'createdAt'],
}

function buildColumns(rows: Row[], preferred: string[]): Column[] {
  const keys = new Set<string>()
  rows.slice(0, 25).forEach((r) => Object.keys(r).forEach((k) => keys.add(k)))
  const ordered = [
    ...preferred.filter((k) => keys.has(k)),
    ...[...keys].filter((k) => !preferred.includes(k)),
  ]
  return ordered.slice(0, 8).map((key) => ({
    key,
    label: key.replace(/_/g, ' '),
    kind: isMoneyKey(key) && typeof rows[0]?.[key] === 'number'
      ? 'money'
      : isStatusKey(key)
        ? 'status'
        : isDateKey(key) || looksLikeDate(rows[0]?.[key])
          ? 'date'
          : 'text',
  }))
}

function CellValue({ col, row, currency }: { col: Column; row: Row; currency: string }) {
  const v = row[col.key]
  if (col.kind === 'status') return <StatusBadge status={displayValue(v)} />
  if (col.kind === 'money') {
    const n = Number(v)
    if (!Number.isFinite(n)) return <span>{displayValue(v)}</span>
    // Fields suffixed Usd are US-dollar amounts — never render them as the table's default currency.
    return <span className="tabular font-bold">{formatMoney(n, /usd$/i.test(col.key) ? 'USD' : currency)}</span>
  }
  if (col.kind === 'date') {
    const t = new Date(v as string | number).getTime()
    return <span className="text-muted-foreground">{Number.isFinite(t) ? fmtDate(v as string) : displayValue(v)}</span>
  }
  return <span className={col.key === 'id' || /name|sku|email/i.test(col.key) ? 'font-semibold' : 'text-muted-foreground'}>{displayValue(v)}</span>
}

export function RealTable({
  rows, kind, currency, emptyTitle, emptyBody, minWidth = 760,
}: {
  rows: Row[]
  kind: 'orders' | 'products' | 'users' | 'inquiries'
  currency: string
  emptyTitle: string
  emptyBody?: string
  minWidth?: number
}) {
  const columns = useMemo(() => (rows.length ? buildColumns(rows, PREFERRED[kind] ?? []) : []), [rows, kind])

  if (!columns.length) return <EmptyState icon={Download} title={emptyTitle} body={emptyBody} />

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]" style={{ minWidth }}>
          <thead>
            <tr className="border-b bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              {columns.map((c) => (
                <th key={c.key} className={`px-4 py-3 font-bold ${c.kind === 'money' ? 'text-right' : ''}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={(typeof row.id === 'string' || typeof row.id === 'number' ? String(row.id) : '') + i} className="border-b last:border-0 transition-colors hover:bg-muted/40">
                {columns.map((c) => (
                  <td key={c.key} className={`max-w-[280px] truncate px-4 py-3 ${c.kind === 'money' ? 'text-right' : ''}`}>
                    <CellValue col={c} row={row} currency={currency} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t px-4 py-2.5">
        <span className="text-[12px] font-semibold text-muted-foreground">{rows.length} rows · live from the API</span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[12px]"
          onClick={() => {
            toCSV(rows.map((r) => {
              const o: Record<string, unknown> = {}
              columns.forEach((c) => (o[c.label] = displayValue(r[c.key])))
              return o
            }), `playbeat-${kind}.csv`)
            toast.success(`Exported ${rows.length} rows`)
          }}
        >
          <Download className="mr-1.5 h-3.5 w-3.5" /> Export CSV
        </Button>
      </div>
    </>
  )
}
