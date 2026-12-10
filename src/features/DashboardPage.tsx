import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Leaf,
  Package,
  RefreshCw,
  ShoppingBasket,
  Trash2,
  Wallet,
} from 'lucide-react'
import { useData } from '../data/DataProvider'
import { Badge, Button, Card, EmptyState, Progress } from '../components/ui'
import { cycleStats, findCycle } from '../lib/analytics'
import { currentPeriodKey, periodLabel } from '../lib/dates'
import { formatMoney, percent } from '../lib/money'
import type { Cycle, CycleItem, Settings } from '../types'

function Kpi({
  label,
  value,
  sub,
  icon,
  tone,
}: {
  label: string
  value: string
  sub?: string
  icon: React.ReactNode
  tone: string
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {value}
          </p>
          {sub && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
        </div>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>{icon}</span>
      </div>
    </Card>
  )
}

function BudgetCard({
  cycle,
  items,
  settings,
  currency,
}: {
  cycle: Cycle | undefined
  items: CycleItem[]
  settings: Settings
  currency: string
}) {
  if (!cycle) {
    return (
      <Card className="p-5">
        <p className="text-sm text-slate-500">No active cycle yet.</p>
        <Link to="/cycles" className="mt-2 inline-block text-sm text-emerald-600 hover:underline dark:text-emerald-400">
          Create one
        </Link>
      </Card>
    )
  }
  const stats = cycleStats(cycle, items)
  const budget =
    cycle.budgetCents ??
    (cycle.type === 'monthly' ? settings.monthlyBudgetCents : settings.weeklyBudgetCents)
  const progress = budget ? percent(stats.spentCents, budget) : 0
  const tone = progress >= 100 ? 'red' : progress >= 80 ? 'amber' : cycle.type === 'monthly' ? 'violet' : 'emerald'
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Badge tone={cycle.type === 'monthly' ? 'violet' : 'amber'}>
              {cycle.type === 'monthly' ? 'Monthly' : 'Weekly'}
            </Badge>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {periodLabel(cycle.type, cycle.periodKey)}
            </span>
          </div>
          <p className="mt-3 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {formatMoney(stats.spentCents, currency)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            of {budget ? formatMoney(budget, currency) : 'no budget'}
          </p>
        </div>
        <Badge tone={cycle.status === 'completed' ? 'emerald' : 'sky'}>
          {cycle.status}
        </Badge>
      </div>
      <Progress value={progress} tone={tone} className="mt-4" />
      <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{progress}% used</span>
        <span>
          {budget
            ? progress >= 100
              ? `${formatMoney(stats.spentCents - budget, currency)} over`
              : `${formatMoney(budget - stats.spentCents, currency)} left`
            : 'Set a budget in Settings'}
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
        <span className="text-slate-500 dark:text-slate-400">
          {stats.done}/{stats.total} items checked
        </span>
        <Link
          to={`/lists?cycle=${cycle.id}`}
          className="inline-flex items-center gap-1 font-medium text-emerald-600 hover:underline dark:text-emerald-400"
        >
          Open list <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </Card>
  )
}

export function DashboardPage() {
  const { cycles, items, pantry, waste, settings, loading, loadDemo, populateCurrent } = useData()
  const currency = settings.currency

  const monthly = findCycle(cycles, 'monthly', currentPeriodKey('monthly'))
  const weekly = findCycle(cycles, 'weekly', currentPeriodKey('weekly'))
  const monthlyItems = items.filter((i) => i.cycleId === monthly?.id)
  const weeklyItems = items.filter((i) => i.cycleId === weekly?.id)
  const monthStats = monthly ? cycleStats(monthly, monthlyItems) : null
  const weekStats = weekly ? cycleStats(weekly, weeklyItems) : null

  const now = new Date()
  const wasteThisMonth = waste
    .filter((w) => {
      const d = new Date(w.loggedAt)
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    })
    .reduce((sum, w) => sum + (w.costCents ?? 0), 0)

  const lowPantry = pantry.filter(
    (p) => p.minThreshold != null && p.qtyOnHand < p.minThreshold,
  ).length

  const completed = cycles
    .filter((c) => c.status === 'completed')
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
    .slice(0, 5)

  if (!loading && cycles.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Dashboard
        </h1>
        <EmptyState
          icon={<ShoppingBasket className="h-6 w-6" />}
          title="Nothing planned yet"
          description="Add your recurring items, then CartCycle will build monthly and weekly shopping lists automatically."
        >
          <Link to="/templates">
            <Button>
              <Package className="h-4 w-4" /> Add item templates
            </Button>
          </Link>
          <Button variant="subtle" onClick={() => void loadDemo()}>
            <RefreshCw className="h-4 w-4" /> Load demo data
          </Button>
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Monthly groceries and weekly vegetables, at a glance.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="subtle" size="sm" onClick={() => void populateCurrent()}>
            <RefreshCw className="h-3.5 w-3.5" /> Sync templates
          </Button>
          <Link to="/templates">
            <Button size="sm">
              <Package className="h-4 w-4" /> Add items
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="This month"
          value={formatMoney(monthStats?.spentCents ?? 0, currency)}
          sub={`${monthStats?.done ?? 0}/${monthStats?.total ?? 0} items`}
          icon={<Wallet className="h-4 w-4" />}
          tone="bg-violet-500/15 text-violet-500"
        />
        <Kpi
          label="This week"
          value={formatMoney(weekStats?.spentCents ?? 0, currency)}
          sub={`${weekStats?.done ?? 0}/${weekStats?.total ?? 0} items`}
          icon={<Leaf className="h-4 w-4" />}
          tone="bg-emerald-500/15 text-emerald-500"
        />
        <Kpi
          label="Pantry alerts"
          value={String(lowPantry)}
          sub="items below threshold"
          icon={<Package className="h-4 w-4" />}
          tone="bg-amber-500/15 text-amber-500"
        />
        <Kpi
          label="Waste this month"
          value={formatMoney(wasteThisMonth, currency)}
          sub={`${waste.length} logs total`}
          icon={<Trash2 className="h-4 w-4" />}
          tone="bg-red-500/15 text-red-500"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <BudgetCard cycle={monthly} items={monthlyItems} settings={settings} currency={currency} />
        <BudgetCard cycle={weekly} items={weeklyItems} settings={settings} currency={currency} />
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent completed cycles</h2>
          <Link to="/history" className="text-xs text-emerald-600 hover:underline dark:text-emerald-400">
            View history
          </Link>
        </div>
        {completed.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Complete a cycle from the Lists page to see it here.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {completed.map((cycle) => {
              const stats = cycleStats(cycle, items.filter((i) => i.cycleId === cycle.id))
              return (
                <li key={cycle.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                      <CalendarDays className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {periodLabel(cycle.type, cycle.periodKey)}
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">
                        {cycle.type} · {stats.total} items
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {formatMoney(stats.spentCents, currency)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
