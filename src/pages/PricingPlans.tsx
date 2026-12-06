import { PhaseTwoModule } from '@/components/phase-two'

export default function PricingPlans() {
  return (
    <PhaseTwoModule
      title="Pricing Plans"
      description="Recurring plan management."
      module="No pricing plans exist yet"
      needed="A /api/plans endpoint (list + CRUD) plus the billing integration that subscribes customers to plans. Current storefront pricing lives in the Service Catalog (/catalog)."
    />
  )
}
