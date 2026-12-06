import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'
import { Card, CardContent } from '@/components/ui/card'
import { PageHeader } from '@/components/shared'

const FAQS = [
  {
    q: 'Where does the data in this console come from?',
    a: 'Everything is fetched live from the PlayBeat Admin API at https://api.playbeat.digital (the playbeat-admin-api Cloudflare Worker): /api/overview for KPIs, /api/orders, /api/products, /api/users, /api/analytics/summary and /api/adsense/summary. There is no local database and no demo dataset in this app.',
  },
  {
    q: 'Why do the tables and charts show empty states?',
    a: 'Because the store genuinely has no records yet. The API returns real empty arrays, and this console mirrors that honestly — it will never render seeded or sample rows to look busier than reality.',
  },
  {
    q: 'Why is Analytics showing “Not connected”?',
    a: 'The worker reports GA4 and AdSense as not configured. Once GA4_PROPERTY_ID + the service-account secret and the AdSense credentials are set on the worker (wrangler secret put …), these cards switch to live figures automatically.',
  },
  {
    q: 'Can I add orders, products or customers from the console?',
    a: 'Not yet. The Phase-1 API is read-only except the payment webhook. Write endpoints (POST/PUT for orders, products, users) are Phase 2 — until then every list is read-only so the console can never invent records.',
  },
  {
    q: 'How do payments get into the system?',
    a: 'Payment providers hit POST /api/payments/webhook. Per the worker’s own response, signature verification must be added before webhook events can mark orders as paid.',
  },
  {
    q: 'How do I refresh the data?',
    a: 'Use the “Refresh data” bar under the navbar, the lightning button in the navbar, or the Refresh buttons on each page. All endpoints are re-fetched in parallel with cache disabled, so you always see the current truth.',
  },
]

export default function Faq() {
  return (
    <div className="animate-in-fade">
      <PageHeader title="FAQ" description="How this console works and why some things are intentionally empty." />
      <Card>
        <CardContent className="p-5">
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`}>
                <AccordionTrigger className="text-left text-[14px] font-bold">{f.q}</AccordionTrigger>
                <AccordionContent className="text-[13px] leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  )
}
