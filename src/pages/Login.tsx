import { useState, type FormEvent } from 'react'
import { Loader2, Lock, LogIn, ShieldAlert } from 'lucide-react'
import { Logo } from '@/components/layout/logo'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { API_BASE, SESSION_HOURS } from '@/lib/api'
import { useAuth } from '@/lib/auth'

export default function Login() {
  const { reason, login } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await login(username.trim(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed — try again.')
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="text-xl font-extrabold tracking-tight">PlayBeat</span>
          </div>
          <p className="text-center text-[12.5px] text-muted-foreground">
            Console · live data from {API_BASE.replace('https://', '')}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Admin sign in</CardTitle>
            <CardDescription>
              Sessions last {SESSION_HOURS} hours. The API rejects every request without a valid token.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {reason === 'expired' && (
              <Alert className="mb-4">
                <ShieldAlert className="h-4 w-4" />
                <AlertDescription>Session expired or revoked — sign in again.</AlertDescription>
              </Alert>
            )}
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pb-login-username">Username</Label>
                <Input
                  id="pb-login-username"
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={busy}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pb-login-password">Password</Label>
                <Input
                  id="pb-login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy}
                />
              </div>
              {error && (
                <Alert variant="destructive">
                  <ShieldAlert className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" className="w-full gap-2" disabled={busy || !username || !password}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                {busy ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
            <p className="mt-4 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
              <Lock className="mt-0.5 h-3 w-3 shrink-0" />
              Credentials are the ADMIN_USERNAME / ADMIN_PASSWORD worker secrets. Change them any time with
              `wrangler secret put`.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
