import { Navigate, Route, Routes } from 'react-router'
import { Loader2 } from 'lucide-react'
import AppLayout from './components/layout/app-layout'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'
import Catalog from './pages/Catalog'
import Orders from './pages/Orders'
import Customers from './pages/Customers'
import Billing from './pages/Billing'
import PricingPlans from './pages/PricingPlans'
import Projects from './pages/Projects'
import SalesAgents from './pages/SalesAgents'
import Inquiries from './pages/Inquiries'
import Settings from './pages/Settings'
import Preferences from './pages/Preferences'
import Faq from './pages/Faq'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import { useAuth } from './lib/auth'
import { DataProvider } from './lib/data'

export default function App() {
  const { status } = useAuth()

  if (status === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (status === 'anon') return <Login />

  return (
    <DataProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/pricing-plans" element={<PricingPlans />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/sales-agents" element={<SalesAgents />} />
          <Route path="/inquiries" element={<Inquiries />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/preferences" element={<Preferences />} />
          <Route path="/faq" element={<Faq />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </DataProvider>
  )
}
