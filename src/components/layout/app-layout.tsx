import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { RefreshCw, RotateCw } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { SidebarContent } from './sidebar'
import { Navbar } from './navbar'
import { Button } from '@/components/ui/button'
import { useData } from '@/lib/data'
import { cn } from '@/lib/utils'

export default function AppLayout() {
  const { refreshing, refresh, snap } = useData()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('pb_sidebar_collapsed') === '1')

  useEffect(() => {
    localStorage.setItem('pb_sidebar_collapsed', collapsed ? '1' : '0')
  }, [collapsed])

  useEffect(() => {
    setMobileOpen(false)
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden transition-[width] duration-200 lg:block',
          collapsed ? 'w-[68px]' : 'w-64'
        )}
      >
        <SidebarContent collapsed={collapsed} />
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SidebarContent mobile onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className={cn('flex min-h-dvh flex-col transition-[padding] duration-200', collapsed ? 'lg:pl-[68px]' : 'lg:pl-64')}>
        <Navbar onOpenMobile={() => setMobileOpen(true)} collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
        <div className="sticky top-16 z-20 -mt-px border-b bg-background/95 px-4 py-1.5 backdrop-blur lg:px-6">
          <div className="mx-auto flex max-w-[1400px] items-center gap-3">
            <span className="text-[11.5px] font-semibold text-muted-foreground">
              {snap.fetchedAt
                ? `Live data · fetched ${new Date(snap.fetchedAt).toLocaleTimeString()}${refreshing ? ' · refreshing…' : ''}`
                : 'Connecting to API…'}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto h-7 gap-1.5 px-2 text-[11.5px] font-bold"
              onClick={refresh}
              disabled={refreshing}
            >
              {refreshing ? <RotateCw className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Refresh data
            </Button>
          </div>
        </div>
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
        <footer className="px-6 pb-5 text-center text-[11px] text-muted-foreground">
          PlayBeat Console · every number on this screen comes live from api.playbeat.digital — no demo data
        </footer>
      </div>
    </div>
  )
}
