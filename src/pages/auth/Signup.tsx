import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { useAuth } from '@/lib/auth'

export default function Signup() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (name.trim().length < 2) errs.name = 'Enter your full name'
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errs.email = 'Enter a valid email address'
    if (password.length < 8) errs.password = 'Use at least 8 characters'
    if (!terms) errs.terms = 'Please accept the terms to continue'
    setErrors(errs)
    if (Object.keys(errs).length) return
    login(email, name)
    toast.success('Account created — welcome aboard')
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="animate-in-fade">
      <h2 className="text-2xl font-extrabold tracking-tight">Create account</h2>
      <p className="mt-1 text-[13.5px] text-muted-foreground">
        Already have access? <Link to="/auth/login" className="font-bold text-primary hover:underline">Sign in</Link>
      </p>

      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="name">Full name</Label>
          <Input id="name" autoComplete="name" placeholder="Ava Sterling" value={name} onChange={(e) => setName(e.target.value)} className={errors.name ? 'border-destructive' : ''} />
          {errors.name && <p className="text-[12px] font-semibold text-destructive">{errors.name}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} className={errors.email ? 'border-destructive' : ''} />
          {errors.email && <p className="text-[12px] font-semibold text-destructive">{errors.email}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" autoComplete="new-password" placeholder="Minimum 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} className={errors.password ? 'border-destructive' : ''} />
          {errors.password && <p className="text-[12px] font-semibold text-destructive">{errors.password}</p>}
        </div>
        <div>
          <label className="flex items-start gap-2 text-[13px] font-medium">
            <Checkbox className="mt-0.5" checked={terms} onCheckedChange={(v) => setTerms(v === true)} />
            <span>I agree to the <span className="font-bold text-primary">Terms of Service</span> and <span className="font-bold text-primary">Privacy Policy</span></span>
          </label>
          {errors.terms && <p className="mt-1 text-[12px] font-semibold text-destructive">{errors.terms}</p>}
        </div>
        <Button type="submit" className="w-full" size="lg">
          <UserPlus className="mr-2 h-4 w-4" /> Create account
        </Button>
      </form>
    </div>
  )
}
