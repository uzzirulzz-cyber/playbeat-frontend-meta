import { PhaseTwoModule } from '@/components/phase-two'

export default function SalesAgents() {
  return (
    <PhaseTwoModule
      title="Sales Agents"
      description="Agent roster, quotas and activity."
      module="No sales agents recorded"
      needed="An /api/agents endpoint (roster + quotas + activity feed) so real agents and their closed deals appear here. No agents are invented in the meantime."
    />
  )
}
