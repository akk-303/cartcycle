import { useMemo, useState } from 'react'
import { Download, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react'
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
  Textarea,
} from '../components/ui'
import { downloadCSV } from '../lib/csv'
import { centsToInput, formatMoney, parseMoneyToCents } from '../lib/money'
import type { Template } from '../types'
import { UNITS } from '../types'

interface FormState {
  name: string
  categoryId: string
  unit: string
  cadence: 'monthly' | 'weekly'
  defaultQty: string
  defaultPrice: string
  storeId: string
  active: boolean
  notes: string
}

const emptyForm: FormState = {
  name: '',
  categoryId: '',
  unit: 'kg',
  cadence: 'monthly',
  defaultQty: '1',
  defaultPrice: '',
  storeId: '',
  active: true,
  notes: '',
}

function toForm(template: Template): FormState {
  return {
    name: template.name,
    categoryId: template.categoryId ?? '',
    unit: template.unit,
    cadence: template.cadence,
    defaultQty: String(template.defaultQty),
    defaultPrice: centsToInput(template.defaultPriceCents),
    storeId: template.storeId ?? '',
    active: template.active,
    notes: template.notes ?? '',
  }
}

export function TemplatesPage() {
  const { templates, categories, stores, settings, loading, addTemplate, updateTemplate, deleteTemplate } =
    useData()
  const [search, setSearch] = useState('')
  const [cadence, setCadence] = useState<'all' | 'monthly' | 'weekly'>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Template | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [error, setError] = useState('')

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return templates
      .filter((t) => (cadence === 'all' ? true : t.cadence === cadence))
      .filter((t) => !needle || t.name.toLowerCase().includes(needle))
  }, [templates, search, cadence])

  function openAdd() {
    setEditing(null)
    setForm(emptyForm)
    setError('')
    setFormOpen(true)
  }

  function openEdit(template: Template) {
    setEditing(template)
    setForm(toForm(template))
    setError('')
    setFormOpen(true)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('Item name is required.')
      return
    }
    const qty = Number(form.defaultQty)
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Default quantity must be greater than zero.')
      return
    }
    const input = {
      name: form.name.trim(),
      categoryId: form.categoryId || null,
      unit: form.unit,
      cadence: form.cadence,
      defaultQty: qty,
      defaultPriceCents: parseMoneyToCents(form.defaultPrice),
      storeId: form.storeId || null,
      active: form.active,
      sortOrder: editing?.sortOrder ?? templates.length,
      notes: form.notes.trim(),
    }
    if (editing) {
      await updateTemplate(editing.id, input)
    } else {
      await addTemplate(input)
    }
    setFormOpen(false)
  }

  function exportTemplates() {
    downloadCSV(
      'cartcycle-templates.csv',
      filtered.map((t) => ({
        Name: t.name,
        Category: categories.find((c) => c.id === t.categoryId)?.name ?? '',
        Cadence: t.cadence,
        Unit: t.unit,
        'Default Qty': t.defaultQty,
        'Default Price': t.defaultPriceCents != null ? t.defaultPriceCents / 100 : '',
        Store: stores.find((s) => s.id === t.storeId)?.name ?? '',
        Active: t.active ? 'yes' : 'no',
        Notes: t.notes ?? '',
      })),
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Templates</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Recurring items that auto-fill your monthly and weekly lists.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="subtle" size="sm" onClick={exportTemplates} disabled={filtered.length === 0}>
            <Download className="h-3.5 w-3.5" /> Export
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add item
          </Button>
        </div>
      </div>

      <Card className="flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items…"
            className="pl-9"
          />
        </div>
        <Select
          value={cadence}
          onChange={(e) => setCadence(e.target.value as typeof cadence)}
          className="w-auto min-w-[150px]"
        >
          <option value="all">All cadences</option>
          <option value="monthly">Monthly</option>
          <option value="weekly">Weekly</option>
        </Select>
      </Card>

      {templates.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="No templates yet"
          description="Add the staples you buy every month and the vegetables you buy weekly. Lists build themselves from here."
        >
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" /> Add first item
          </Button>
        </EmptyState>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-500">
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Cadence</th>
                <th className="px-4 py-3 font-medium">Unit</th>
                <th className="px-4 py-3 text-right font-medium">Def. qty</th>
                <th className="px-4 py-3 text-right font-medium">Def. price</th>
                <th className="px-4 py-3 font-medium">Store</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((template) => {
                const category = categories.find((c) => c.id === template.categoryId)
                const store = stores.find((s) => s.id === template.storeId)
                return (
                  <tr
                    key={template.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800/60 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-800 dark:text-slate-100">{template.name}</span>
                      {!template.active && (
                        <span className="ml-2 text-[11px] text-slate-400">(inactive)</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        {category && (
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: category.color }} />
                        )}
                        {category?.name ?? '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={template.cadence === 'monthly' ? 'violet' : 'amber'}>
                        {template.cadence}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{template.unit}</td>
                    <td className="px-4 py-3 text-right text-slate-500 dark:text-slate-400">{template.defaultQty}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700 dark:text-slate-200">
                      {template.defaultPriceCents != null
                        ? formatMoney(template.defaultPriceCents, settings.currency)
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{store?.name ?? 'Any'}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(template)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          aria-label="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete template "${template.name}"?`)) void deleteTemplate(template.id)
                          }}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-500"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No items match your filters.
            </p>
          )}
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit template' : 'Add template'}
        description="Used to auto-generate monthly and weekly shopping lists."
      >
        <form onSubmit={submit} className="space-y-4">
          <Field label="Name">
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Basmati Rice"
              autoFocus
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <Select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Uncategorised</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Cadence">
              <Select
                value={form.cadence}
                onChange={(e) => setForm({ ...form, cadence: e.target.value as FormState['cadence'] })}
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Unit">
              <Select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Default qty">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultQty}
                onChange={(e) => setForm({ ...form, defaultQty: e.target.value })}
              />
            </Field>
            <Field label={`Price (${settings.currency})`}>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultPrice}
                onChange={(e) => setForm({ ...form, defaultPrice: e.target.value })}
              />
            </Field>
          </div>
          <Field label="Preferred store">
            <Select value={form.storeId} onChange={(e) => setForm({ ...form, storeId: e.target.value })}>
              <option value="">Any store</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300"
            />
            Active (include in auto-generated lists)
          </label>
          <Field label="Notes">
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
          </Field>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save changes' : 'Add template'}</Button>
          </div>
        </form>
      </Modal>

      {loading && <p className="text-center text-sm text-slate-500">Loading…</p>}
    </div>
  )
}
