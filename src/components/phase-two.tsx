import { PageHeader } from '@/components/shared'

/**
 * Honest placeholder for modules the Phase-1 API has no endpoint for.
 * Shows exactly what is missing — never demo data.
 */
export function PhaseTwoModule({ title, description, module, needed }: { title: string; description: string; module: string; needed: string }) {
  return (
    <div className="animate-in-fade">
      <PageHeader title={title} description={description} />
      <div className="rounded-xl border border-dashed bg-card p-10 text-center">
        <p className="text-[15px] font-extrabold">{module}</p>
        <p className="mx-auto mt-2 max-w-lg text-[13px] leading-relaxed text-muted-foreground">
          This module has no endpoint on the PlayBeat Admin API yet, so there is nothing real to show. Per the real-only policy this page will never display demo or placeholder records.
        </p>
        <div className="mx-auto mt-5 max-w-md rounded-lg bg-muted/60 p-3 text-left">
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Phase 2 requires</p>
          <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{needed}</p>
        </div>
      </div>
    </div>
  )
}
