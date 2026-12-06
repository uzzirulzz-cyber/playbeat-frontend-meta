import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { LogOut, Menu, Moon, Search, Sun, ChevronsLeft, ChevronsRight, Zap } from 'lucide-react'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useData } from '@/lib/data'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

export const PAGE_TITLES: [string, string][] = [
  ['/dashboard', 'Dashboard'],
  ['/analytics', 'Analytics'],
  ['/catalog', 'Service Catalog'],
  ['/orders', 'Orders'],
  ['/customers', 'Customers'],
  ['/billing', 'Billing & Payments'],
  ['/pricing-plans', 'Pricing Plans'],
  ['/projects', 'Projects'],
  ['/sales-agents', 'Sales Agents'],
  ['/inquiries', 'Inquiries'],
  ['/settings', 'Settings'],
  ['/preferences', 'Preferences'],
  ['/faq', 'FAQ'],
]

export function pageTitle(pathname: string): string {
  for (const [prefix, title] of PAGE_TITLES) {
    if (pathname.startsWith(prefix)) return title
  }
  return 'Dashboard'
}

export function Navbar({
  onOpenMobile, collapsed, onToggleCollapse,
}: {
  onOpenMobile: () => void
  collapsed: boolean
  onToggleCollapse: () => void
}) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { theme, setTheme } = useTheme()
  const { logout } = useAuth()
  const { snap, refreshing, refresh } = useData()
  const [q, setQ] = useState('')
  const apiUp = snap.health?.ok === true

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const query = q.trim()
    if (!query) return
    if (/^pb[-_]|^ord|order/i.test(query)) {
      navigate(`/orders?q=${encodeURIComponent(query)}`)
    } else if (query.includes('@')) {
      navigate(`/customers?q=${encodeURIComponent(query)}`)
    } else {
      navigate(`/catalog?q=${encodeURIComponent(query)}`)
    }
    toast.info(`Searching for “${query}”`)
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur-md lg:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMobile} aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </Button>
      <h1 className="hidden text-[17px] font-extrabold tracking-tight sm:block">{pageTitle(pathname)}</h1>

      <form onSubmit={submitSearch} className="relative ml-auto hidden w-full max-w-xs md:block" role="search">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search catalog, orders, people…"
          className="h-9 rounded-full bg-muted/60 pl-9 pr-16 text-[13px]"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border bg-background px-1.5 text-[10px] font-semibold text-muted-foreground">
          {navigator.platform?.includes('Mac') ? '⌘K' : 'Ctrl+K'}
        </kbd>
      </form>

      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleCollapse}
        className="hidden lg:inline-flex"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronsRight className="h-4.5 w-4.5" /> : <ChevronsLeft className="h-4.5 w-4.5" />}
      </Button>

      <Button
        variant="ghost" size="icon"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        aria-label="Toggle theme"
      >
        <Sun className="h-[18px] w-[18px] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
        <Moon className="absolute h-[18px] w-[18px] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
      </Button>

      <Button
        variant="ghost" size="icon"
        onClick={refresh}
        disabled={refreshing}
        aria-label="Refresh live data"
      >
        <Zap className={cn('h-[18px] w-[18px]', refreshing && 'animate-pulse text-primary')} />
      </Button>

      <Button
        variant="ghost" size="icon"
        onClick={() => {
          logout()
          toast.info('Signed out — session token cleared.')
        }}
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut className="h-[18px] w-[18px]" />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1.5 text-[12px] font-bold transition-colors hover:bg-muted"
            aria-label="API status"
          >
            <span className={cn('h-2 w-2 rounded-full', apiUp ? 'bg-emerald-500' : refreshing ? 'bg-amber-400 animate-pulse' : 'bg-red-500')} />
            {apiUp ? 'API live' : refreshing ? 'Syncing…' : 'API down'}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuItem disabled className="flex-col items-start gap-0.5 py-2">
            <span className="text-[12.5px] font-bold">api.playbeat.digital</span>
            <span className="text-[11.5px] font-normal text-muted-foreground">
              {snap.overview?.source ?? 'playbeat-admin-api worker'}
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
