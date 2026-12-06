import { CATALOG_SEED } from './catalog-data'
import type {
  Agent, AnalyticsPoint, AppNotification, Customer, Inquiry, Invoice,
  Order, PaymentMethod, Product, Project, RegionRevenue, TopPage,
} from './types'

// Deterministic PRNG so seeded data is stable between reloads
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20261206)
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)]
const between = (min: number, max: number) => Math.round(min + rand() * (max - min))

const DAY = 86400_000
export const now = Date.now()
export const daysAgo = (n: number, jitterHours = 0) =>
  new Date(now - n * DAY - (jitterHours ? rand() * jitterHours * 3600_000 : 0)).toISOString()

const FIRST = ['Amara', 'Daniel', 'Priya', 'Marcus', 'Sofia', 'Liam', 'Yuki', 'Omar', 'Elena', 'Noah', 'Ingrid', 'Rafael', 'Hana', 'Victor', 'Lena', 'Tariq', 'Maya', 'Oscar', 'Nadia', 'Felix', 'Aisha', 'Bruno', 'Clara', 'Diego', 'Sana', 'Tom']
const LAST = ['Okafor', 'Reyes', 'Sharma', 'Webb', 'Rossi', 'Chen', 'Tanaka', 'Haddad', 'Petrova', 'Kim', 'Larsen', 'Silva', 'Kobayashi', 'Dubois', 'Novak', 'Aziz', 'Kaur', 'Lindt', 'Hassan', 'Moreau', 'Diallo', 'Costa', 'Weber', 'Mendez', 'Ali', 'Berg']
const COMPANIES = ['Northwind Traders', 'Atlas Realty Group', 'Lumen Education', 'Vertex FinTech', 'BlueOrbit Media', 'Sahara Logistics', 'Cobalt Health', 'PixelPeak Studio', 'Harbor & Finch', 'Quantum Retail', 'Nordika Consulting', 'Zephyr Airlines', 'Meadowbrook Farms', 'Ironclad Security', 'Solstice Travel', 'Beacon Dental', 'Kite Commerce', 'Everline Energy']
const COUNTRIES = ['United States', 'United Kingdom', 'Germany', 'UAE', 'Pakistan', 'Singapore', 'Canada', 'Australia', 'Netherlands', 'Brazil', 'Japan', 'Saudi Arabia']
const COLORS = ['#0ea5e9', '#8b5cf6', '#f59e0b', '#10b981', '#ef4444', '#6366f1', '#14b8a6', '#f97316', '#ec4899', '#84cc16']
const AGENT_DEFS = [
  { name: 'Sara Mitchell', role: 'Senior Sales Agent' },
  { name: 'James Osei', role: 'Sales Agent' },
  { name: 'Lina Haddad', role: 'Sales Agent' },
  { name: 'Peter Novak', role: 'Partnerships' },
  { name: 'Ayesha Rahman', role: 'Sales Agent' },
]
const NOTES: Record<string, string[]> = {
  call: ['Discovery call — needs e-commerce store with WhatsApp checkout', 'Follow-up call, discussed Enterprise CRM scope', 'Cold call to real-estate broker, sent deck', 'Qualified lead from storefront sign-up'],
  email: ['Sent proposal for Admin Dashboard package', 'Pricing email with tier comparison attached', 'Intro email after service inquiry', 'Sent case study — FinTech dashboard build'],
  demo: ['Walked through LMS demo for education client', 'Screen-share demo of lead pulse system', 'Demo for multi-category marketplace scope'],
  deal: ['Closed Premium E-Commerce Store (Basic)', 'Deal signed — Enterprise Website + Admin CMS', 'Closed CRM + Marketing Automation (Pro)', 'Won MVP Web Application build'],
  'follow-up': ['Follow-up: awaiting legal review', 'Nudge on outstanding invoice', 'Follow-up after demo — requested revised quote'],
}

export interface Seed {
  products: Product[]
  customers: Customer[]
  orders: Order[]
  projects: Project[]
  agents: Agent[]
  inquiries: Inquiry[]
  invoices: Invoice[]
  paymentMethods: PaymentMethod[]
  notifications: AppNotification[]
  analytics: AnalyticsPoint[]
  topPages: TopPage[]
  regions: RegionRevenue[]
}

export function buildSeed(): Seed {
  const agents: Agent[] = AGENT_DEFS.map((a, i) => ({
    id: `AG-0${i + 1}`,
    name: a.name,
    role: a.role,
    email: `${a.name.split(' ')[0].toLowerCase()}@playbeat.digital`,
    quota: between(40_000, 90_000),
    closed: 0,
    activity: Array.from({ length: between(4, 8) }, () => {
      const type = pick(['call', 'email', 'demo', 'deal', 'follow-up'] as const)
      return {
        date: daysAgo(between(0, 14), 12),
        type,
        note: pick(NOTES[type]),
      }
    }).sort((a, b) => +new Date(b.date) - +new Date(a.date)),
  }))

  const products: Product[] = CATALOG_SEED.map((p) => {
    const r = rand()
    return {
      ...p,
      status: r < 0.82 ? 'active' : r < 0.93 ? 'draft' : 'archived',
      sales: between(3, 120),
      rating: Math.round((3.6 + rand() * 1.4) * 10) / 10,
    }
  })

  const customers: Customer[] = FIRST.map((first, i) => ({
    id: `CU-${String(i + 1).padStart(3, '0')}`,
    name: `${first} ${LAST[i]}`,
    email: `${first.toLowerCase()}.${LAST[i].toLowerCase().replace(/[^a-z]/g, '')}@${pick(['gmail.com', 'outlook.com', 'company.com'])}`,
    company: COMPANIES[i % COMPANIES.length],
    country: COUNTRIES[i % COUNTRIES.length],
    status: rand() < 0.82 ? 'active' : rand() < 0.6 ? 'inactive' : 'banned',
    joined: daysAgo(between(30, 400)),
    color: COLORS[i % COLORS.length],
  }))

  const orders: Order[] = Array.from({ length: 96 }, (_, i) => {
    // exponential recency: ~55% of orders land within the last 30 days
    const daysBack = Math.min(365, Math.floor(-Math.log(1 - rand()) * 55))
    const p = pick(products)
    const c = pick(customers)
    const r = rand()
    const status: Order['status'] = r < 0.64 ? 'paid' : r < 0.82 ? 'pending' : r < 0.93 ? 'cancelled' : 'refunded'
    return {
      id: `PB-2026-${String(4100 + i)}`,
      customerId: c.id,
      sku: p.sku,
      amount: Math.round(p.price * (0.85 + rand() * 0.4)),
      status,
      channel: pick(['storefront', 'storefront', 'storefront', 'manual', 'direct'] as const),
      date: daysAgo(daysBack, 20),
      agentId: pick(agents).id,
    }
  }).sort((a, b) => +new Date(b.date) - +new Date(a.date))

  const projects: Project[] = Array.from({ length: 10 }, (_, i) => {
    const p = pick(products)
    const c = pick(customers)
    const r = rand()
    return {
      id: `PRJ-${String(i + 1).padStart(2, '0')}`,
      name: p.name.length > 42 ? p.name.slice(0, 42) + '…' : p.name,
      client: c.company,
      sku: p.sku,
      progress: between(5, 100),
      status: r < 0.55 ? 'in-progress' : r < 0.75 ? 'review' : r < 0.9 ? 'on-hold' : 'completed',
      due: daysAgo(-between(5, 90)),
      budget: p.intlPrice,
      spent: 0,
      team: Array.from({ length: between(2, 4) }, () => pick(agents).name),
    }
  })
  projects.forEach((p) => (p.spent = Math.round(p.budget * (p.progress / 100) * (0.9 + rand() * 0.3))))

  agents.forEach((a) => {
    a.closed = orders.filter((o) => o.agentId === a.id && o.status === 'paid').length
  })

  const inquiries: Inquiry[] = Array.from({ length: 18 }, (_, i) => {
    const c = pick(customers)
    const p = pick(products)
    const r = rand()
    const status: Inquiry['status'] = r < 0.4 ? 'new' : r < 0.8 ? 'replied' : 'closed'
    return {
      id: `INQ-${String(i + 1).padStart(3, '0')}`,
      name: c.name,
      email: c.email,
      subject: `Question about ${p.name}`,
      message: `Hi, I'm interested in the ${p.name} (${p.tier} tier). Could you share a detailed scope, timeline and payment terms? We are based in ${c.country}.`,
      status,
      date: daysAgo(between(0, 21), 10),
    }
  }).sort((a, b) => +new Date(b.date) - +new Date(a.date))

  const invoices: Invoice[] = orders.slice(0, 14).map((o, i) => {
    const c = customers.find((x) => x.id === o.customerId)!
    const r = rand()
    return {
      id: `INV-2026-${String(120 + i)}`,
      customer: c.company,
      amount: o.amount,
      status: r < 0.6 ? 'paid' : r < 0.85 ? 'pending' : 'overdue',
      issued: o.date,
      due: daysAgo(-between(3, 30), 1),
    }
  })

  const paymentMethods: PaymentMethod[] = [
    { id: 'pm-1', brand: 'Visa', last4: '4242', holder: 'PlayBeat Digital LLC', exp: '09/28', primary: true },
    { id: 'pm-2', brand: 'Mastercard', last4: '5544', holder: 'PlayBeat Digital LLC', exp: '02/27', primary: false },
    { id: 'pm-3', brand: 'PayPal', last4: 'biz@playbeat.digital', holder: 'PlayBeat Digital LLC', exp: '—', primary: false },
  ]

  const notifications: AppNotification[] = [
    { id: 'n1', title: 'New order received', body: 'A customer just checked out via the storefront rail.', time: daysAgo(0, 3), read: false },
    { id: 'n2', title: 'Payment settled', body: 'Rapid Gateway payout of $8,240 has been settled.', time: daysAgo(0, 8), read: false },
    { id: 'n3', title: 'New inquiry', body: 'Enterprise CRM inquiry from Northwind Traders.', time: daysAgo(1, 2), read: false },
    { id: 'n4', title: 'Invoice overdue', body: 'INV-2026-127 is 6 days past due.', time: daysAgo(1, 9), read: true },
    { id: 'n5', title: 'Catalog updated', body: 'PB-SVC-EDU-AI price synced from catalog xlsx.', time: daysAgo(2, 4), read: true },
    { id: 'n6', title: 'Sales agent milestone', body: 'Sara Mitchell reached 80% of monthly quota.', time: daysAgo(3, 6), read: true },
  ]

  const analytics: AnalyticsPoint[] = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * DAY)
    const weekday = d.getDay()
    const weekendDip = weekday === 0 || weekday === 6 ? 0.62 : 1
    const views = Math.round((1400 + Math.sin(i / 4.5) * 320 + rand() * 260) * weekendDip)
    const ctr = 2.1 + rand() * 1.6
    return {
      date: d.toISOString().slice(0, 10),
      views,
      clicks: Math.round(views * (ctr / 100)),
      earnings: Math.round(views * 0.0062 * (0.8 + rand() * 0.5) * 100) / 100,
    }
  })

  const topPages: TopPage[] = [
    { path: '/services', views: 24180, ctr: 3.4, rpm: 8.12 },
    { path: '/', views: 19840, ctr: 2.8, rpm: 6.45 },
    { path: '/services/ecommerce', views: 11230, ctr: 3.9, rpm: 9.87 },
    { path: '/checkout', views: 8940, ctr: 1.2, rpm: 3.1 },
    { path: '/services/crm', views: 7612, ctr: 3.1, rpm: 7.9 },
    { path: '/blog/lead-generation-playbook', views: 5230, ctr: 2.4, rpm: 5.6 },
    { path: '/contact', views: 4180, ctr: 2.0, rpm: 4.2 },
  ]

  const regions: RegionRevenue[] = [
    { region: 'North America', revenue: 84200, orders: 34, share: 38 },
    { region: 'Europe', revenue: 61400, orders: 27, share: 27 },
    { region: 'GCC / MENA', revenue: 42800, orders: 18, share: 19 },
    { region: 'Asia Pacific', revenue: 26500, orders: 11, share: 12 },
    { region: 'South America', revenue: 9400, orders: 4, share: 4 },
  ]

  return { products, customers, orders, projects, agents, inquiries, invoices, paymentMethods, notifications, analytics, topPages, regions }
}
