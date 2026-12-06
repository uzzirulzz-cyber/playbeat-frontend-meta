import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { LogIn, Info } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { useAuth } from '@/lib/auth'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('admin@playbeat.digital')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errs.email = 'Enter a valid email address'
    if (password.length < 6) errs.password = 'Password must be at least 6 characters'
    setErrors(errs)
    if (Object.keys(errs).length) return
    login(email)
    toast.success('Welcome back to PlayBeat Console')
    const from = (location.state as { from?: string } | null)?.from
    navigate(from && from !== '/auth/login' ? from : '/dashboard', { replace: true })
  }

  return (
    <div className="animate-in-fade">
      <h2 className="text-2xl font-extrabold tracking-tight">Sign in</h2>
      <p className="mt-1 text-[13.5px] text-muted-foreground">
        New here? <Link to="/auth/signup" className="font-bold text-primary hover:underline">Create an account</Link>
      </p>

      <div className="mt-5 flex items-start gap-2 rounded-lg border border-primary/25 bg-primary/5 p-3 text-[12px] leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <span>
          Demo environment — the live console authenticates via Google passwordless allowlist
          (<code className="rounded bg-muted px-1">pb:admin:allowlist:v1</code>). Any email + 6-char password signs in here.
        </span>
      </div>

      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email" type="email" autoComplete="email"
            value={email} onChange={(e) => setEmail(e.target.value)}
            className={errors.email ? 'border-destructive' : ''}
          />
          {errors.email && <p className="text-[12px] font-semibold text-destructive">{errors.email}</p>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/auth/recover-password" className="text-[12.5px] font-bold text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="password" type="password" autoComplete="current-password" placeholder="••••••••"
            value={password} onChange={(e) => setPassword(e.target.value)}
            className={errors.password ? 'border-destructive' : ''}
          />
          {errors.password && <p className="text-[12px] font-semibold text-destructive">{errors.password}</p>}
        </div>
        <label className="flex items-center gap-2 text-[13px] font-medium">
          <Checkbox checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
          Keep me signed in on this device
        </label>
        <Button type="submit" className="w-full" size="lg">
          <LogIn className="mr-2 h-4 w-4" /> Sign in
        </Button>
      </form>
    </div>
  )
}
