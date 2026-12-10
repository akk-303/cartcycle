import { useState } from 'react'
import { AlertTriangle, Package, Pencil, Plus, Trash2, Trash } from 'lucide-react'
import { useData } from '../data/DataProvider'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
} from '../components/ui'
import { formatDate } from '../lib/dates'
import { formatMoney, formatQty, parseMoneyToCents, parseQty } from '../lib/money'
import type { PantryItem } from '../types'
import { UNITS } from '../types'

const LOCATIONS = ['Pantry', 'Fridge', 'Freezer', 'Shelf']

export function PantryPage() {
  const { pantry, waste, settings, loading, addPantry, updatePantry, deletePantry, addWaste } = useData()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<PantryItem | null>(null)
  const [wasteFor, setWasteFor] = useState<PantryItem | null>(null)

  const [name, setName] = useState('')
  const [unit, setUnit] = useState('kg')
  const [qty, setQty] = useState('0')
  const [threshold, setThreshold] = useState('')
  const [location, setLocation] = useState('Pantry')
  const [expiresAt, setExpiresAt] = useState('')
  const [error, setError] = useState('')

  const [wasteQty, setWasteQty] = useState('')
  const [wasteReason, setWasteReason] = useState<'spoiled' | 'expired' | 'damaged' | 'other'>('spoiled')
  const [wasteCost, setWasteCost] = useState('')

  function openAdd() {
    setEditing(null)
    setName('')
    setUnit('kg')
    setQty('0')
    setThreshold('')
    setLocation('Pantry')
    setExpiresAt('')
    setError('')
    setFormOpen(true)
  }

  function openEdit(item: PantryItem) {
    setEditing(item)
    setName(item.name)
    setUnit(item.unit)
    setQty(String(item.qtyOnHand))
    setThreshold(item.minThreshold != null ? String(item.minThreshold) : '')
    setLocation(item.location)
    setExpiresAt(item.expiresAt ?? '')
    setError('')
    setFormOpen(true)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const parsedQty = parseQty(qty)
    if (!name.trim()) {
      setError('Name is required.')
      return
    }
    if (parsedQty == null) {
      setError('Enter a valid quantity.')
      return
    }
    const payload = {
      name: name.trim(),
      unit,
      qtyOnHand: parsedQty,
      minThreshold: threshold ? parseQty(threshold) : null,
      location,
      expiresAt: expiresAt || null,
    }
    if (editing) {
      await updatePantry(editing.id, payload)
    } else {
      await addPantry(payload)
    }
    setFormOpen(false)
  }

  async function submitWaste(e: React.FormEvent) {
    e.preventDefault()
    if (!wasteFor) return
    const parsed = parseQty(wasteQty)
    if (parsed == null || parsed <= 0) return
    await addWaste({
      name: wasteFor.name,
      qtyWasted: parsed,
      unit: wasteFor.unit,
      reason: wasteReason,
      costCents: parseMoneyToCents(wasteCost),
    })
    const remaining = Math.max(0, wasteFor.qtyOnHand - parsed)
    await updatePantry(wasteFor.id, { qtyOnHand: remaining })
    setWasteFor(null)
    setWasteQty('')
    setWasteCost('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Pantry</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track stock on hand, low-stock thresholds and waste.
          </p>
        </div>
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-4 w-4" /> Add pantry item
        </Button>
      </div>

      {pantry.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="Pantry is empty"
          description="Add what you currently have at home to get low-stock and expiry alerts."
        >
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add item
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pantry.map((item) => {
            const low = item.minThreshold != null && item.qtyOnHand < item.minThreshold
            const expiring = item.expiresAt != null
            return (
              <Card key={item.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{item.name}</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">{item.location}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      aria-label="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remove ${item.name} from pantry?`)) void deletePantry(item.id)
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-500"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                  {formatQty(item.qtyOnHand, item.unit)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {low && (
                    <Badge tone="red">
                      <AlertTriangle className="h-3 w-3" /> Low stock
                    </Badge>
                  )}
                  {expiring && <Badge tone="amber">Exp {formatDate(item.expiresAt as string)}</Badge>}
                  {item.minThreshold != null && (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500">
                      min {formatQty(item.minThreshold, item.unit)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setWasteFor(item)
                    setWasteQty('')
                    setWasteCost('')
                    setWasteReason('spoiled')
                  }}
                  className="mt-3 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-500 dark:text-slate-400"
                >
                  <Trash className="h-3.5 w-3.5" /> Log waste
                </button>
              </Card>
            )
          })}
        </div>
      )}

      <Card className="p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Waste log</h2>
        {waste.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">No waste logged yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {waste.slice(0, 8).map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-700 dark:text-slate-200">{log.name}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {formatQty(log.qtyWasted, log.unit)} · {log.reason} · {formatDate(log.loggedAt)}
                  </p>
                </div>
                <span className="text-slate-600 dark:text-slate-300">
                  {log.costCents != null ? formatMoney(log.costCents, settings.currency) : '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit pantry item' : 'Add pantry item'}
      >
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rice" autoFocus />
          </Field>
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
            <Field label="Qty on hand">
              <Input type="number" min="0" step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} />
            </Field>
            <Field label="Low at">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                placeholder="optional"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Location">
              <Select value={location} onChange={(e) => setLocation(e.target.value)}>
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Expires on" hint="Optional">
              <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
            </Field>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save' : 'Add item'}</Button>
          </div>
        </form>
      </Modal>

      {wasteFor && (
        <Modal open onClose={() => setWasteFor(null)} title={`Log waste — ${wasteFor.name}`}>
          <form onSubmit={submitWaste} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Qty wasted (${wasteFor.unit})`}>
                <Input type="number" min="0" step="0.01" value={wasteQty} onChange={(e) => setWasteQty(e.target.value)} />
              </Field>
              <Field label={`Cost (${settings.currency})`} hint="Optional">
                <Input type="number" min="0" step="0.01" value={wasteCost} onChange={(e) => setWasteCost(e.target.value)} />
              </Field>
            </div>
            <Field label="Reason">
              <Select value={wasteReason} onChange={(e) => setWasteReason(e.target.value as typeof wasteReason)}>
                <option value="spoiled">Spoiled</option>
                <option value="expired">Expired</option>
                <option value="damaged">Damaged</option>
                <option value="other">Other</option>
              </Select>
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setWasteFor(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger">
                Log waste
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {loading && <p className="text-center text-sm text-slate-500">Loading…</p>}
    </div>
  )
}
