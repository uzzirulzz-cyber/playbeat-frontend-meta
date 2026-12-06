import { useOutletContext } from 'react-router'
import { Headset, Phone, Mail, Presentation, Handshake, RefreshCcw, Trophy } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { PageHeader, PersonAvatar } from '@/components/shared'
import { usd, fmtDateShort, timeAgo } from '@/lib/format'
import type { Db } from '@/lib/db'

const ACT_META = {
  call: { icon: Phone, cls: 'bg-info/10 text-info' },
  email: { icon: Mail, cls: 'bg-primary/10 text-primary' },
  demo: { icon: Presentation, cls: 'bg-violet-500/10 text-violet-500' },
  deal: { icon: Handshake, cls: 'bg-success/10 text-success' },
  'follow-up': { icon: RefreshCcw, cls: 'bg-warning/10 text-warning' },
} as const

export default function SalesAgents() {
  const { db, mutate } = useOutletContext<Db>()

  return (
    <div className="animate-in-fade">
      <PageHeader title="Sales Agents" description="Daily activity feed and quota attainment for the outbound team." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {db.agents.map((a) => {
          const effective = Math.min(100, Math.round((a.closed * 9800 / a.quota) * 100))
          return (
            <Card key={a.id}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <PersonAvatar name={a.name} />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-extrabold">{a.name}</p>
                    <p className="truncate text-[11.5px] text-muted-foreground">{a.role}</p>
                  </div>
                </div>
                <div className="mt-3.5">
                  <div className="mb-1 flex items-center justify-between text-[11.5px] font-semibold">
                    <span className="text-muted-foreground">Closed-won · {a.closed} deals</span>
                    <span className="tabular">{effective}%</span>
                  </div>
                  <Progress value={effective} className="h-1.5" />
                </div>
                <p className="mt-2 text-[11.5px] font-medium text-muted-foreground">
                  Quota {usd(a.quota)} · est. {usd(a.closed * 9800, true)} booked
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {db.agents.map((a) => (
          <Card key={a.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2.5 text-[14.5px] font-extrabold">
                <PersonAvatar name={a.name} size="sm" /> {a.name}
              </CardTitle>
              <span className="text-[11.5px] font-semibold text-muted-foreground">{a.activity.length} activities · 14d</span>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {a.activity.map((act, i) => {
                  const M = ACT_META[act.type]
                  const Icon = M.icon
                  return (
                    <li key={i} className="flex items-start gap-3">
                      <span className={`mt-0.5 rounded-md p-1.5 ${M.cls}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-semibold leading-snug">{act.note}</p>
                        <p className="mt-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                          {act.type.replace('-', ' ')} · {fmtDateShort(act.date)} ({timeAgo(act.date)})
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>
              <button
                onClick={() => {
                  mutate((d) => ({
                    ...d,
                    agents: d.agents.map((x) =>
                      x.id === a.id
                        ? { ...x, activity: [{ date: new Date().toISOString(), type: 'call' as const, note: 'Logged follow-up call from console' }, ...x.activity] }
                        : x
                    ),
                  }))
                }}
                className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-bold text-primary hover:underline"
              >
                <Headset className="h-3.5 w-3.5" /> Log activity
              </button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <CardContent className="flex flex-wrap items-center gap-3 p-4 text-[12.5px]">
          <Trophy className="h-4 w-4 text-warning" />
          <span className="font-bold">Top performer:</span>
          <span>{[...db.agents].sort((x, y) => y.closed - x.closed)[0]?.name} — most closed-won deals this cycle.</span>
        </CardContent>
      </Card>
    </div>
  )
}
