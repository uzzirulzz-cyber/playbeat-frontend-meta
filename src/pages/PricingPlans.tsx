import { useState } from 'react'
import { Link } from 'react-router'
import { Check, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PageHeader } from '@/components/shared'
import { cn } from '@/lib/utils'

interface Plan {
  name: string
  tagline: string
  monthly: number
  yearly: number
  highlight?: boolean
  cta: string
  features: string[]
}

const PLANS: Plan[] = [
  {
    name: 'Basic',
    tagline: 'Launch-ready builds for single goals',
    monthly: 540,
    yearly: 490,
    cta: 'Start with Basic',
    features: [
      '8-page conversion-focused website',
      'Lead capture with WhatsApp & email routing',
      'Technical SEO schema + Core Web Vitals',
      '30-day defect fix window',
      'Managed cloud deploy',
    ],
  },
  {
    name: 'Professional',
    tagline: 'The most popular tier for growing teams',
    monthly: 1080,
    yearly: 970,
    highlight: true,
    cta: 'Scale with Professional',
    features: [
      'Everything in Basic, plus:',
      '12+ modular sections with CMS collections',
      'Role-based admin publishing studio',
      'Multi-language readiness + SEO automation',
      '90-day support with configuration help',
      'Priority delivery queue',
    ],
  },
  {
    name: 'Enterprise',
    tagline: 'Multi-system platforms with SLA',
    monthly: 1980,
    yearly: 1780,
    cta: 'Talk to sales',
    features: [
      'Everything in Professional, plus:',
      'Multi-role management platform + RBAC',
      'SLA-backed support & priority channel',
      'Omnichannel CRM — Email + WhatsApp + Leads',
      'Dedicated delivery lead',
      'Quarterly growth review',
    ],
  },
]

export default function PricingPlans() {
  const [yearly, setYearly] = useState(true)

  return (
    <div className="animate-in-fade">
      <PageHeader title="Pricing Plans" description="Console view of the tier ladder published on playbeat.digital/services.">
        <div className="flex items-center rounded-full border bg-card p-1">
          <button
            onClick={() => setYearly(false)}
            className={cn('rounded-full px-4 py-1.5 text-[12.5px] font-bold transition-colors', !yearly ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            Monthly
          </button>
          <button
            onClick={() => setYearly(true)}
            className={cn('flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-bold transition-colors', yearly ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            Yearly <span className={cn('rounded-full px-1.5 text-[10px]', yearly ? 'bg-primary-foreground/20' : 'bg-success/10 text-success')}>-10%</span>
          </button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {PLANS.map((p) => {
          const price = yearly ? p.yearly : p.monthly
          return (
            <div
              key={p.name}
              className={cn(
                'relative flex flex-col rounded-xl border bg-card p-6 transition-shadow hover:shadow-md',
                p.highlight && 'border-primary/60 ring-2 ring-primary/25'
              )}
            >
              {p.highlight && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 gap-1 bg-primary text-primary-foreground hover:bg-primary">
                  <Sparkles className="h-3 w-3" /> Most popular
                </Badge>
              )}
              <p className="text-[16px] font-extrabold">{p.name}</p>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">{p.tagline}</p>
              <p className="mt-4 flex items-end gap-1.5">
                <span className="tabular text-[34px] font-extrabold leading-none tracking-tight">${price.toLocaleString()}</span>
                <span className="pb-1 text-[12.5px] font-semibold text-muted-foreground">/mo{yearly ? ' · billed yearly' : ''}</span>
              </p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[13px]">
                    <span className={cn('mt-0.5 rounded-full p-0.5', p.highlight ? 'bg-primary/15 text-primary' : 'bg-success/10 text-success')}>
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <span className="font-medium leading-snug">{f}</span>
                  </li>
                ))}
              </ul>
              <Button asChild variant={p.highlight ? 'default' : 'outline'} className="mt-6 w-full">
                <Link to="/orders">{p.cta}</Link>
              </Button>
            </div>
          )
        })}
      </div>

      <p className="mt-6 text-center text-[12.5px] text-muted-foreground">
        Prices shown are storefront list (PK-market USD). Intl B2B floors are enforced per catalog — sales below the minimum require owner approval.
      </p>
    </div>
  )
}
