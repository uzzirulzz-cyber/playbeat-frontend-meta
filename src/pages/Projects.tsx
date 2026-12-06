import { PhaseTwoModule } from '@/components/phase-two'

export default function Projects() {
  return (
    <PhaseTwoModule
      title="Projects"
      description="Client project delivery tracking."
      module="No projects recorded"
      needed="A /api/projects endpoint (list + CRUD) so real client engagements tracked in delivery appear here. This page will stay empty rather than show sample projects."
    />
  )
}
