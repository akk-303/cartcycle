import { Suspense } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  BarChart3,
  CalendarRange,
  LayoutDashboard,
  ListChecks,
  Package,
  Settings,
  ShoppingBasket,
  Warehouse,
} from 'lucide-react'
import { useData } from '../data/DataProvider'
import { cn } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/lists', label: 'Lists', icon: ListChecks, end: false },
  { to: '/templates', label: 'Templates', icon: Package, end: false },
  { to: '/cycles', label: 'Cycles', icon: CalendarRange, end: false },
  { to: '/pantry', label: 'Pantry', icon: Warehouse, end: false },
  { to: '/history', label: 'History', icon: BarChart3, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
]

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
        <ShoppingBasket className="h-5 w-5" />
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
        CartCycle
      </span>
    </Link>
  )
}

function NavLinks({ horizontal = false }: { horizontal?: boolean }) {
  return (
    <nav className={cn('flex gap-1', horizontal ? 'overflow-x-auto' : 'flex-col')}>
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
              horizontal && 'shrink-0',
              isActive
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200',
            )
          }
        >
          <Icon className="h-[18px] w-[18px]" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

export function Layout() {
  const { settings } = useData()

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#05100b]">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 px-4 py-5 dark:border-slate-800/80 lg:flex">
        <div className="px-2">
          <Brand />
        </div>
        <div className="mt-8 flex-1">
          <NavLinks />
        </div>
        <div className="rounded-xl border border-slate-200 px-3 py-3 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Local-first mode</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            Data is stored in this browser. Currency {settings.currency}. Back up from Settings.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-slate-50/85 backdrop-blur dark:border-slate-800/80 dark:bg-[#05100b]/85">
          <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-8">
            <div className="lg:hidden">
              <Brand />
            </div>
            <div className="hidden text-sm text-slate-500 dark:text-slate-400 lg:block">
              Monthly groceries &amp; weekly vegetables
            </div>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
              {settings.currency}
            </span>
          </div>
          <div className="border-t border-slate-200 px-3 py-1.5 dark:border-slate-800/80 lg:hidden">
            <NavLinks horizontal />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <Suspense fallback={<div className="py-20 text-center text-sm text-slate-500">Loading…</div>}>
            <Outlet />
          </Suspense>
        </main>

        <footer className="border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-400 dark:border-slate-800/80 dark:text-slate-600">
          CartCycle · Data stays in this browser.
        </footer>
      </div>
    </div>
  )
}
