import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { format, parseISO } from 'date-fns'
import { Download, History as HistoryIcon } from 'lucide-react'
import { useData } from '../data/DataProvider'
import { Badge, Button, Card, EmptyState } from '../components/ui'
import { categoryTotals, cycleStats } from '../lib/analytics'
import { downloadCSV } from '../lib/csv'
import { lastMonthKeys, periodLabel } from '../lib/dates'
import { formatMoney, formatMoneyShort } from '../lib/money'

export function HistoryPage() {
  const { cycles, items, waste, categories, settings, loading } = useData()
  const currency = settings.currency
  const isDark = settings.theme === 'dark'

  const months = lastMonthKeys(6)
  const monthlyData = months.map((key) => {
    const cycle = cycles.find((c) => c.type === 'monthly' && c.periodKey === key)
    const cents = cycle ? cycleStats(cycle, items).spentCents : 0
    return { label: format(parseISO(`${key}-01`), 'MMM'), value: cents / 100 }
  })

  const categoryData = useMemo(() => categoryTotals(items, categories), [items, categories])
  const completed = cycles
    .filter((c) => c.status === 'completed')
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))

  const wasteCents = waste.reduce((sum, w) => sum + (w.costCents ?? 0), 0)

  const axisColor = isDark ? '#94a3b8' : '#64748b'
  const gridColor = isDark ? '#1e293b' : '#e2e8f0'
  const tooltipStyle = {
    background: isDark ? '#0f172a' : '#ffffff',
    border: `1px solid ${isDark ? '#1e293b' : '#e2e8f0'}`,
    borderRadius: 12,
    fontSize: 12,
    color: isDark ? '#e2e8f0' : '#0f172a',
  }

  function exportCycles() {
    downloadCSV(
      'cartcycle-cycles.csv',
      completed.map((cycle) => {
        const stats = cycleStats(cycle, items)
        return {
          Type: cycle.type,
          Period: cycle.periodKey,
          Status: cycle.status,
          Budget: cycle.budgetCents != null ? cycle.budgetCents / 100 : '',
          Spent: stats.spentCents / 100,
          Items: stats.total,
          Checked: stats.done,
          'Completed At': cycle.completedAt ? new Date(cycle.completedAt).toISOString() : '',
        }
      }),
    )
  }

  function exportWaste() {
    downloadCSV(
      'cartcycle-waste.csv',
      waste.map((w) => ({
        Date: new Date(w.loggedAt).toISOString().slice(0, 10),
        Item: w.name,
        Qty: w.qtyWasted,
        Unit: w.unit,
        Reason: w.reason,
        Cost: w.costCents != null ? w.costCents / 100 : '',
      })),
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">History</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Spending trends, category breakdown and waste.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="subtle" size="sm" onClick={exportCycles} disabled={completed.length === 0}>
            <Download className="h-3.5 w-3.5" /> Cycles CSV
          </Button>
          <Button variant="subtle" size="sm" onClick={exportWaste} disabled={waste.length === 0}>
            <Download className="h-3.5 w-3.5" /> Waste CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="p-4 lg:col-span-3">
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Monthly spend (6 months)</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(value) => formatMoneyShort(Number(value) * 100, currency)}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                contentStyle={tooltipStyle}
                formatter={(value) => [formatMoney(Number(value) * 100, currency), 'Spent']}
              />
              <Bar dataKey="value" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Spend by category</h2>
          {categoryData.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-sm text-slate-500">
              Check off items to see categories.
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie data={categoryData} dataKey="cents" nameKey="name" innerRadius={48} outerRadius={74} paddingAngle={2} stroke="none">
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatMoney(Number(value), currency)} />
                </PieChart>
              </ResponsiveContainer>
              <ul className="mt-2 space-y-1">
                {categoryData.slice(0, 5).map((entry) => (
                  <li key={entry.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                      {entry.name}
                    </span>
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {formatMoney(entry.cents, currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
            Waste cost (all time)
          </p>
          <p className="mt-2 text-2xl font-semibold text-red-500">{formatMoney(wasteCents, currency)}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{waste.length} logged items</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
            Completed cycles
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{completed.length}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">across all periods</p>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Completed cycles</h2>
        {completed.length === 0 ? (
          <EmptyState
            icon={<HistoryIcon className="h-6 w-6" />}
            title="No completed cycles"
            description="Finish a shopping cycle from the Lists page and it will appear here."
          >
            <Link to="/lists">
              <Button variant="subtle" size="sm">Go to lists</Button>
            </Link>
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-500">
                  <th className="px-3 py-2 font-medium">Cycle</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 text-right font-medium">Items</th>
                  <th className="px-3 py-2 text-right font-medium">Spent</th>
                  <th className="px-3 py-2 text-right font-medium">Budget</th>
                </tr>
              </thead>
              <tbody>
                {completed.map((cycle) => {
                  const stats = cycleStats(cycle, items)
                  return (
                    <tr key={cycle.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/60">
                      <td className="px-3 py-2.5">
                        <span className="font-medium text-slate-800 dark:text-slate-100">
                          {periodLabel(cycle.type, cycle.periodKey)}
                        </span>
                        <span className="ml-2">
                          <Badge tone={cycle.type === 'monthly' ? 'violet' : 'amber'}>{cycle.type}</Badge>
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge tone="emerald">completed</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400">
                        {stats.done}/{stats.total}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-800 dark:text-slate-100">
                        {formatMoney(stats.spentCents, currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400">
                        {cycle.budgetCents != null ? formatMoney(cycle.budgetCents, currency) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {loading && <p className="text-center text-sm text-slate-500">Loading…</p>}
    </div>
  )
}
