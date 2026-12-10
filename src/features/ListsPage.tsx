import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Check,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShoppingCart,
  Trash2,
} from 'lucide-react'
import { useData } from '../data/DataProvider'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Progress,
  Select,
  Textarea,
  cn,
} from '../components/ui'
import { cycleStats } from '../lib/analytics'
import { currentPeriodKey, periodLabel } from '../lib/dates'
import { centsToInput, formatMoney, formatQty, parseMoneyToCents, parseQty, percent } from '../lib/money'
import type { Cycle, CycleItem } from '../types'
import { UNITS } from '../types'

function findCurrent(cycles: Cycle[], type: Cycle['type']): Cycle | undefined {
  const key = currentPeriodKey(type)
  return cycles.find((c) => c.type === type && c.periodKey === key)
}

export function ListsPage() {
  const {
    cycles,
    items,
    templates,
    categories,
    stores,
    settings,
    loading,
    addAdHocItem,
    toggleItem,
    updateItem,
    deleteItem,
    completeCycle,
    reopenCycle,
    populateCurrent,
  } = useData()
  const [params, setParams] = useSearchParams()
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<CycleItem | null>(null)

  const monthly = findCurrent(cycles, 'monthly')
  const weekly = findCurrent(cycles, 'weekly')
  const selected =
    cycles.find((c) => c.id === params.get('cycle')) ?? monthly ?? weekly ?? cycles[0]

  const list = useMemo(
    () => items.filter((i) => i.cycleId === selected?.id).sort((a, b) => a.sortOrder - b.sortOrder),
    [items, selected],
  )
  const stats = selected ? cycleStats(selected, items) : { spentCents: 0, plannedCents: 0, done: 0, total: 0 }
  const budget =
    selected?.budgetCents ??
    (selected?.type === 'monthly' ? settings.monthlyBudgetCents : settings.weeklyBudgetCents)
  const progress = budget ? percent(stats.spentCents, budget) : 0
  const currency = settings.currency

  function selectCycle(cycle: Cycle | undefined) {
    if (!cycle) return
    const next = new URLSearchParams(params)
    next.set('cycle', cycle.id)
    setParams(next, { replace: true })
  }

  if (!selected) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Lists</h1>
        <EmptyState
          icon={<ShoppingCart className="h-6 w-6" />}
          title="No cycles yet"
          description="Create the current monthly and weekly cycles, then add your items."
        >
          <Button onClick={() => void populateCurrent()}>
            <RefreshCw className="h-4 w-4" /> Create current cycles
          </Button>
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Lists</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {periodLabel(selected.type, selected.periodKey)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="subtle" size="sm" onClick={() => void populateCurrent()}>
            <RefreshCw className="h-3.5 w-3.5" /> Sync templates
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add item
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={selected.id === monthly?.id ? 'primary' : 'subtle'}
          size="sm"
          onClick={() => selectCycle(monthly)}
          disabled={!monthly}
        >
          Monthly
        </Button>
        <Button
          variant={selected.id === weekly?.id ? 'primary' : 'subtle'}
          size="sm"
          onClick={() => selectCycle(weekly)}
          disabled={!weekly}
        >
          Weekly
        </Button>
        <Select
          value={selected.id}
          onChange={(e) => selectCycle(cycles.find((c) => c.id === e.target.value))}
          className="ml-auto w-auto min-w-[190px]"
        >
          {cycles.map((cycle) => (
            <option key={cycle.id} value={cycle.id}>
              {periodLabel(cycle.type, cycle.periodKey)} · {cycle.status}
            </option>
          ))}
        </Select>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {formatMoney(stats.spentCents, currency)} spent
              {budget ? ` of ${formatMoney(budget, currency)}` : ''}
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              {stats.done}/{stats.total} checked · {formatMoney(stats.plannedCents, currency)} planned
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={selected.status === 'completed' ? 'emerald' : 'sky'}>{selected.status}</Badge>
            {selected.status === 'completed' ? (
              <Button variant="subtle" size="sm" onClick={() => void reopenCycle(selected.id)}>
                <RotateCcw className="h-3.5 w-3.5" /> Reopen
              </Button>
            ) : (
              <Button variant="subtle" size="sm" onClick={() => void completeCycle(selected.id)}>
                <Check className="h-3.5 w-3.5" /> Complete cycle
              </Button>
            )}
          </div>
        </div>
        {budget && (
          <div className="mt-3">
            <Progress value={progress} tone={progress >= 100 ? 'red' : progress >= 80 ? 'amber' : 'emerald'} />
          </div>
        )}
      </Card>

      {list.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart className="h-6 w-6" />}
          title="This list is empty"
          description="Add items from your templates or create a one-off item for this cycle."
        >
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add item
          </Button>
          <Button variant="subtle" onClick={() => void populateCurrent()}>
            <RefreshCw className="h-4 w-4" /> Pull from templates
          </Button>
        </EmptyState>
      ) : (
        <Card className="divide-y divide-slate-100 dark:divide-slate-800">
          {list.map((item) => {
            const category = categories.find((c) => c.id === item.categoryId)
            const store = stores.find((s) => s.id === item.actualStoreId)
            const price = item.actualPriceCents ?? item.plannedPriceCents
            return (
              <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => void toggleItem(item.id)}
                  className="h-5 w-5 shrink-0 rounded border-slate-300"
                  aria-label={`Toggle ${item.name}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'truncate text-sm font-medium',
                        item.checked
                          ? 'text-slate-400 line-through dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100',
                      )}
                    >
                      {item.name}
                    </span>
                    {category && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: category.color }}
                        title={category.name}
                      />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {formatQty(item.plannedQty, item.unit)}
                    {price != null ? ` · ${formatMoney(price, currency)}/${item.unit}` : ''}
                    {store ? ` · ${store.name}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {formatMoney(
                      Math.round((item.actualQty ?? item.plannedQty) * (item.actualPriceCents ?? item.plannedPriceCents ?? 0)),
                      currency,
                    )}
                  </p>
                  {item.checked && item.actualQty != null && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      actual {formatQty(item.actualQty, item.unit)}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    aria-label="Edit actuals"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Remove ${item.name} from this list?`)) void deleteItem(item.id)
                    }}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-500"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </Card>
      )}

      {addOpen && (
        <AddItemModal
          cycleId={selected.id}
          templates={templates}
          categories={categories}
          stores={stores}
          currency={currency}
          onClose={() => setAddOpen(false)}
          onAdd={async (input) => {
            await addAdHocItem(selected.id, input)
            setAddOpen(false)
          }}
        />
      )}

      {editing && (
        <EditItemModal
          item={editing}
          stores={stores}
          currency={currency}
          onClose={() => setEditing(null)}
          onSave={async (patch) => {
            await updateItem(editing.id, patch)
            setEditing(null)
          }}
        />
      )}

      {loading && <p className="text-center text-sm text-slate-500">Loading…</p>}
    </div>
  )
}

function AddItemModal({
  templates,
  categories,
  stores,
  currency,
  onClose,
  onAdd,
}: {
  cycleId: string
  templates: ReturnType<typeof useData>['templates']
  categories: ReturnType<typeof useData>['categories']
  stores: ReturnType<typeof useData>['stores']
  currency: string
  onClose: () => void
  onAdd: (input: {
    templateId: string | null
    name: string
    categoryId: string | null
    unit: string
    plannedQty: number
    plannedPriceCents: number | null
    actualQty: null
    actualPriceCents: null
    actualStoreId: string | null
    notes: string
  }) => Promise<void>
}) {
  const [templateId, setTemplateId] = useState('')
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [unit, setUnit] = useState('kg')
  const [qty, setQty] = useState('1')
  const [price, setPrice] = useState('')
  const [storeId, setStoreId] = useState('')
  const [error, setError] = useState('')

  function applyTemplate(id: string) {
    setTemplateId(id)
    const t = templates.find((x) => x.id === id)
    if (!t) return
    setName(t.name)
    setCategoryId(t.categoryId ?? '')
    setUnit(t.unit)
    setQty(String(t.defaultQty))
    setPrice(t.defaultPriceCents != null ? centsToInput(t.defaultPriceCents) : '')
    setStoreId(t.storeId ?? '')
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const finalName = name.trim()
    const finalQty = parseQty(qty)
    if (!finalName) {
      setError('Enter an item name.')
      return
    }
    if (finalQty == null || finalQty <= 0) {
      setError('Enter a quantity greater than zero.')
      return
    }
    await onAdd({
      templateId: templateId || null,
      name: finalName,
      categoryId: categoryId || null,
      unit,
      plannedQty: finalQty,
      plannedPriceCents: parseMoneyToCents(price),
      actualQty: null,
      actualPriceCents: null,
      actualStoreId: storeId || null,
      notes: '',
    })
  }

  return (
    <Modal open onClose={onClose} title="Add item" description="Pick a template or add a one-off item.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="From template" hint="Optional">
          <Select value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
            <option value="">Custom item</option>
            {templates
              .filter((t) => t.active)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.cadence})
                </option>
              ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tomatoes" />
          </Field>
          <Field label="Category">
            <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Uncategorised</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Unit">
            <Select value={unit} onChange={(e) => setUnit(e.target.value)}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Qty">
            <Input type="number" min="0" step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
          <Field label={`Price (${currency})`}>
            <Input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
          </Field>
        </div>
        <Field label="Store">
          <Select value={storeId} onChange={(e) => setStoreId(e.target.value)}>
            <option value="">Any store</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        {error && <p className="text-sm text-red-500">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Add item</Button>
        </div>
      </form>
    </Modal>
  )
}

function EditItemModal({
  item,
  stores,
  currency,
  onClose,
  onSave,
}: {
  item: CycleItem
  stores: ReturnType<typeof useData>['stores']
  currency: string
  onClose: () => void
  onSave: (patch: Partial<CycleItem>) => Promise<void>
}) {
  const [qty, setQty] = useState(item.actualQty != null ? String(item.actualQty) : '')
  const [price, setPrice] = useState(centsToInput(item.actualPriceCents))
  const [storeId, setStoreId] = useState(item.actualStoreId ?? '')
  const [notes, setNotes] = useState(item.notes ?? '')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const parsedQty = parseQty(qty)
    await onSave({
      actualQty: parsedQty,
      actualPriceCents: parseMoneyToCents(price),
      actualStoreId: storeId || null,
      notes,
      checked: true,
      checkedAt: Date.now(),
    })
  }

  return (
    <Modal open onClose={onClose} title={`Actuals — ${item.name}`} description="Record what you actually bought.">
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
          Planned: {formatQty(item.plannedQty, item.unit)}
          {item.plannedPriceCents != null ? ` · ${formatMoney(item.plannedPriceCents, currency)}/${item.unit}` : ''}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Actual qty (${item.unit})`}>
            <Input type="number" min="0" step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
          <Field label={`Actual price (${currency})`}>
            <Input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
          </Field>
        </div>
        <Field label="Store">
          <Select value={storeId} onChange={(e) => setStoreId(e.target.value)}>
            <option value="">Any store</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Notes">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save actuals</Button>
        </div>
      </form>
    </Modal>
  )
}
