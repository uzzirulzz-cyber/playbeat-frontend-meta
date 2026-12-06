import { PhaseTwoModule } from '@/components/phase-two'

export default function Inquiries() {
  return (
    <PhaseTwoModule
      title="Inquiries"
      description="Inbound leads and contact requests."
      module="No inquiries recorded"
      needed="An /api/inquiries endpoint fed by the storefront contact/lead forms, so real inbound leads land here with their status trail."
    />
  )
}
