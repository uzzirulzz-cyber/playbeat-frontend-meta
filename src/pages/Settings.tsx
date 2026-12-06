import { useState, type FormEvent } from 'react'
import { Save, ShieldCheck, BellRing, DatabaseBackup } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { PageHeader } from '@/components/shared'
import { useAuth } from '@/lib/auth'

interface NotifPref {
  newOrder: boolean
  payout: boolean
  inquiry: boolean
  weeklyDigest: boolean
}

const PREFS_KEY = 'pb_console_prefs_v1'

function loadPrefs(): NotifPref {
  try {
    return { newOrder: true, payout: true, inquiry: true, weeklyDigest: false, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }
  } catch {
    return { newOrder: true, payout: true, inquiry: true, weeklyDigest: false }
  }
}

export default function Settings() {
  const { user } = useAuth()
  const [profile, setProfile] = useState({ name: user?.name ?? '', email: user?.email ?? '', company: 'PlayBeat Digital LLC' })
  const [prefs, setPrefs] = useState<NotifPref>(loadPrefs)

  const saveProfile = (e: FormEvent) => {
    e.preventDefault()
    if (profile.name.trim().length < 2) return toast.error('Name is too short')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profile.email)) return toast.error('Enter a valid email')
    localStorage.setItem('pb_console_auth_v1', JSON.stringify({ name: profile.name.trim(), email: profile.email }))
    toast.success('Profile saved — reload to refresh the navbar identity')
  }

  const savePrefs = () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    toast.success('Notification preferences saved')
  }

  return (
    <div className="animate-in-fade">
      <PageHeader title="Settings" description="Account profile, security and notification routing." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
              <ShieldCheck className="h-4.5 w-4.5 text-primary" /> Profile
            </CardTitle>
            <CardDescription>Shown across the console and on issued invoices.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="s-name">Full name</Label>
                <Input id="s-name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-email">Email</Label>
                <Input id="s-email" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s-company">Company</Label>
                <Input id="s-company" value={profile.company} onChange={(e) => setProfile({ ...profile, company: e.target.value })} />
              </div>
              <Button type="submit"><Save className="mr-2 h-4 w-4" /> Save profile</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
                <BellRing className="h-4.5 w-4.5 text-primary" /> Notifications
              </CardTitle>
              <CardDescription>Choose which events reach the console bell.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1">
              {(
                [
                  ['newOrder', 'New orders', 'Alert when a checkout completes on any rail'],
                  ['payout', 'Payout settlements', 'Rapid Gateway and manual rail settlements'],
                  ['inquiry', 'New inquiries', 'Contact-form and storefront service questions'],
                  ['weeklyDigest', 'Weekly digest', 'Monday summary of revenue and pipeline'],
                ] as [keyof NotifPref, string, string][]
              ).map(([key, title, desc], i, arr) => (
                <div key={key}>
                  <div className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="text-[13.5px] font-bold">{title}</p>
                      <p className="text-[12px] text-muted-foreground">{desc}</p>
                    </div>
                    <Switch checked={prefs[key]} onCheckedChange={(v) => setPrefs({ ...prefs, [key]: v })} aria-label={title} />
                  </div>
                  {i < arr.length - 1 && <Separator />}
                </div>
              ))}
              <Button variant="outline" className="mt-3" onClick={savePrefs}>Save preferences</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[15px] font-extrabold">
                <DatabaseBackup className="h-4.5 w-4.5 text-primary" /> Data & access
              </CardTitle>
              <CardDescription>Security posture of this console snapshot.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5">
                <span className="font-semibold">Admin allowlist</span>
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-bold text-success">pb:admin:allowlist:v1</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5">
                <span className="font-semibold">Secrets in repo</span>
                <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-bold text-success">Excluded</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2.5">
                <span className="font-semibold">Storefront checkout gate</span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">Sign-up enforced</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
