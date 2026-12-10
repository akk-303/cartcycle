import { Link } from 'react-router-dom'
import { CalendarRange, Check, RefreshCw, RotateCcw, Trash2 } from 'lucide-react'
import { useData } from '../data/DataProvider'
import { Badge, Button, Card, EmptyState, Progress } from '../components/ui'
import { cycleStats } from '../lib/analytics'
import { periodLabel } from '../lib/dates'
import { formatMoney, percent } from '../lib/money'

export function CyclesPage() {
  const {
    cycles,
    items,
    settings,
    loading,
    populateCurrent,
    completeCycle,
    reopenCycle,
    deleteCycle,
  } = useData()

  const sorted = [...cycles].sort((a, b) => b.periodKey.localeCompare(a.periodKey))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Cycles</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Every monthly and weekly shopping cycle.
          </p>
        </div>
        <Button variant="subtle" size="sm" onClick={() => void populateCurrent()}>
          <RefreshCw className="h-3.5 w-3.5" /> Create current cycles
        </Button>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<CalendarRange className="h-6 w-6" />}
          title="No cycles yet"
          description="Create the current monthly and weekly cycles to start planning."
        >
          <Button onClick={() => void populateCurrent()}>
            <RefreshCw className="h-4 w-4" /> Create current cycles
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {sorted.map((cycle) => {
            const stats = cycleStats(cycle, items)
            const budget =
              cycle.budgetCents ??
              (cycle.type === 'monthly' ? settings.monthlyBudgetCents : settings.weeklyBudgetCents)
            const progress = budget ? percent(stats.spentCents, budget) : 0
            return (
              <Card key={cycle.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone={cycle.type === 'monthly' ? 'violet' : 'amber'}>{cycle.type}</Badge>
                      <Badge tone={cycle.status === 'completed' ? 'emerald' : 'sky'}>{cycle.status}</Badge>
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {periodLabel(cycle.type, cycle.periodKey)}
                    </h2>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      {cycle.startsAt} → {cycle.endsAt}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {formatMoney(stats.spentCents, settings.currency)}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      of {budget ? formatMoney(budget, settings.currency) : '—'}
                    </p>
                  </div>
                </div>

                <Progress
                  value={progress}
                  tone={progress >= 100 ? 'red' : progress >= 80 ? 'amber' : 'emerald'}
                  className="mt-4"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {stats.done}/{stats.total} items checked
                  </span>
                  <span>{progress}%</span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link to={`/lists?cycle=${cycle.id}`}>
                    <Button size="sm" variant="subtle">
                      Open list
                    </Button>
                  </Link>
                  {cycle.status === 'completed' ? (
                    <Button size="sm" variant="ghost" onClick={() => void reopenCycle(cycle.id)}>
                      <RotateCcw className="h-3.5 w-3.5" /> Reopen
                    </Button>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => void completeCycle(cycle.id)}>
                      <Check className="h-3.5 w-3.5" /> Complete
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Delete this cycle and all its items?')) void deleteCycle(cycle.id)
                    }}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-400 transition hover:bg-red-500/10 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {loading && <p className="text-center text-sm text-slate-500">Loading…</p>}
    </div>
  )
}
