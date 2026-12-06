import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Bell, LogOut, Menu, Moon, Search, Settings, Sun, User as UserIcon, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/lib/auth'
import { initials, timeAgo } from '@/lib/format'
import type { Db } from '@/lib/db'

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
  db, mutate, onOpenMobile, collapsed, onToggleCollapse,
}: {
  db: Db['db']
  mutate: Db['mutate']
  onOpenMobile: () => void
  collapsed: boolean
  onToggleCollapse: () => void
}) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const [q, setQ] = useState('')

  const unread = useMemo(() => db.notifications.filter((n) => !n.read).length, [db.notifications])
  const title = pageTitle(pathname)
  const [notifOpen, setNotifOpen] = useState(false)

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const query = q.trim()
    if (!query) return
    if (/^pb-\d|^pb-20/i.test(query)) {
      navigate(`/orders?q=${encodeURIComponent(query)}`)
    } else if (query.includes('@')) {
      navigate(`/customers?q=${encodeURIComponent(query)}`)
    } else {
      navigate(`/catalog?q=${encodeURIComponent(query)}`)
    }
    toast.info(`Searching for “${query}”`)
  }

  const markAllRead = () => {
    mutate((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) }))
    setNotifOpen(false)
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur-md lg:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMobile} aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </Button>
      <h1 className="hidden text-[17px] font-extrabold tracking-tight sm:block">{title}</h1>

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

      <DropdownMenu open={notifOpen} onOpenChange={setNotifOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
            <Bell className="h-[18px] w-[18px]" />
            {unread > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                {unread}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel className="flex items-center justify-between">
            Notifications
            {unread > 0 && (
              <button onClick={markAllRead} className="text-[11px] font-bold text-primary hover:underline">
                Mark all read
              </button>
            )}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <div className="max-h-80 overflow-y-auto">
            {db.notifications.map((n) => (
              <DropdownMenuItem key={n.id} className="flex cursor-default flex-col items-start gap-0.5 py-2.5" onSelect={(e) => e.preventDefault()}>
                <span className="flex w-full items-center gap-2 text-[13px] font-bold">
                  {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                  {n.title}
                  <span className="ml-auto text-[10px] font-medium text-muted-foreground">{timeAgo(n.time)}</span>
                </span>
                <span className="text-[12px] leading-snug text-muted-foreground">{n.body}</span>
              </DropdownMenuItem>
            ))}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-1 transition-colors hover:bg-muted lg:pr-3" aria-label="Account menu">
            <Avatar className="h-8 w-8 border">
              <AvatarFallback className="bg-primary/15 text-[12px] font-extrabold text-primary">
                {initials(user?.name ?? 'PB')}
              </AvatarFallback>
            </Avatar>
            <span className="hidden text-left leading-tight lg:block">
              <span className="block text-[13px] font-bold">{user?.name}</span>
              <span className="block text-[11px] text-muted-foreground">{user?.email}</span>
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel className="font-normal">
            <p className="text-[13px] font-bold">{user?.name}</p>
            <Badge variant="secondary" className="mt-1 text-[10px]">Administrator</Badge>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/settings"><UserIcon className="mr-2 h-4 w-4" /> Profile & Settings</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/preferences"><Settings className="mr-2 h-4 w-4" /> Preferences</Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => { logout(); toast.success('Signed out') }}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
