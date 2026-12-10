import { useEffect, useRef, useState } from 'react'
import {
  Download,
  Database,
  Moon,
  Plus,
  RefreshCw,
  Store as StoreIcon,
  Sun,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react'
import { useData } from '../data/DataProvider'
import { Badge, Button, Card, Field, Input, Select, cn } from '../components/ui'
import { downloadBackup, downloadCSV } from '../lib/csv'
import { centsToInput, formatMoney, parseMoneyToCents } from '../lib/money'
import type { Backup } from '../types'

const STORE_TYPES = [
  { value: 'supermarket', label: 'Supermarket' },
  { value: 'wet_market', label: 'Wet market' },
  { value: 'online', label: 'Online' },
  { value: 'other', label: 'Other' },
] as const

export function SettingsPage() {
  const {
    stores,
    categories,
    templates,
    cycles,
    items,
    pantry,
    waste,
    settings,
    saveSettings,
    addStore,
    deleteStore,
    addCategory,
    deleteCategory,
    loadDemo,
    clearAll,
    restore,
  } = useData()

  const [currency, setCurrency] = useState(settings.currency)
  const [monthly, setMonthly] = useState(centsToInput(settings.monthlyBudgetCents))
  const [weekly, setWeekly] = useState(centsToInput(settings.weeklyBudgetCents))
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [storeName, setStoreName] = useState('')
  const [storeType, setStoreType] = useState<'supermarket' | 'wet_market' | 'online' | 'other'>('supermarket')
  const [storeColor, setStoreColor] = useState('#3b82f6')

  const [categoryName, setCategoryName] = useState('')
  const [categoryColor, setCategoryColor] = useState('#22c55e')

  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setCurrency(settings.currency)
    setMonthly(centsToInput(settings.monthlyBudgetCents))
    setWeekly(centsToInput(settings.weeklyBudgetCents))
  }, [settings])

  function flash(message: string) {
    setStatus(message)
    setError(null)
    window.setTimeout(() => setStatus(null), 2500)
  }

  async function saveBudgets(e: React.FormEvent) {
    e.preventDefault()
    await saveSettings({
      currency: currency.trim() || '৳',
      monthlyBudgetCents: parseMoneyToCents(monthly),
      weeklyBudgetCents: parseMoneyToCents(weekly),
    })
    flash('Settings saved')
  }

  function buildBackup(): Backup {
    return {
      app: 'cartcycle',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: { stores, categories, templates, cycles, items, pantry, waste, settings },
    }
  }

  async function importBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    try {
      const parsed = JSON.parse(await file.text()) as Backup
      if (parsed.app !== 'cartcycle' || !parsed.data) {
        throw new Error('This file is not a CartCycle backup.')
      }
      if (!window.confirm(`Replace all current data with the backup from ${parsed.exportedAt.slice(0, 10)}?`)) {
        return
      }
      await restore(parsed)
      flash('Backup restored')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Settings</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Budgets, stores, categories and your data.
        </p>
      </div>

      {(status || error) && (
        <div
          className={cn(
            'rounded-xl border px-4 py-3 text-sm',
            error
              ? 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
          )}
        >
          {error ?? status}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Budgets &amp; currency</h2>
          <form onSubmit={saveBudgets} className="mt-4 space-y-3">
            <Field label="Currency symbol">
              <Input value={currency} maxLength={3} onChange={(e) => setCurrency(e.target.value)} className="w-24" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Monthly budget" hint={`≈ ${formatMoney(parseMoneyToCents(monthly), currency)}`}>
                <Input type="number" min="0" step="0.01" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
              </Field>
              <Field label="Weekly budget" hint={`≈ ${formatMoney(parseMoneyToCents(weekly), currency)}`}>
                <Input type="number" min="0" step="0.01" value={weekly} onChange={(e) => setWeekly(e.target.value)} />
              </Field>
            </div>
            <Button type="submit">Save budgets</Button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Appearance</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void saveSettings({ theme: 'light' })}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition',
                  settings.theme === 'light'
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                <Sun className="h-4 w-4" /> Light
              </button>
              <button
                type="button"
                onClick={() => void saveSettings({ theme: 'dark' })}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition',
                  settings.theme === 'dark'
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800',
                )}
              >
                <Moon className="h-4 w-4" /> Dark
              </button>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Data</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {templates.length} templates · {cycles.length} cycles · {items.length} list items · {pantry.length} pantry
            items. Stored in this browser only.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="subtle" size="sm" onClick={() => downloadBackup(buildBackup())}>
              <Download className="h-3.5 w-3.5" /> Backup JSON
            </Button>
            <Button variant="subtle" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Restore
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" onChange={(e) => void importBackup(e)} className="hidden" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={templates.length === 0}
              onClick={() =>
                downloadCSV(
                  'cartcycle-templates.csv',
                  templates.map((t) => ({
                    Name: t.name,
                    Cadence: t.cadence,
                    Unit: t.unit,
                    'Default Qty': t.defaultQty,
                    'Default Price': t.defaultPriceCents != null ? t.defaultPriceCents / 100 : '',
                    Active: t.active ? 'yes' : 'no',
                  })),
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> Templates CSV
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={pantry.length === 0}
              onClick={() =>
                downloadCSV(
                  'cartcycle-pantry.csv',
                  pantry.map((p) => ({
                    Name: p.name,
                    Qty: p.qtyOnHand,
                    Unit: p.unit,
                    'Low at': p.minThreshold ?? '',
                    Location: p.location,
                    Expires: p.expiresAt ?? '',
                  })),
                )
              }
            >
              <Download className="h-3.5 w-3.5" /> Pantry CSV
            </Button>
          </div>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                if (window.confirm('Load demo data? This replaces current data.')) void loadDemo()
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Load demo data
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (window.confirm('Delete all cycles, items, pantry and waste? Templates and settings stay.')) void clearAll()
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear shopping data
            </Button>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <StoreIcon className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Stores</h2>
          </div>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {stores.map((store) => (
              <li key={store.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: store.color }} />
                  {store.name}
                  <Badge>{store.type.replace('_', ' ')}</Badge>
                </span>
                <button
                  type="button"
                  onClick={() => void deleteStore(store.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-500"
                  aria-label="Delete store"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <Field label="New store" className="flex-1">
              <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="Store name" />
            </Field>
            <Field label="Type">
              <Select value={storeType} onChange={(e) => setStoreType(e.target.value as typeof storeType)}>
                {STORE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            <input
              type="color"
              value={storeColor}
              onChange={(e) => setStoreColor(e.target.value)}
              className="h-10 w-10 rounded-lg border border-slate-300 bg-transparent dark:border-slate-700"
              aria-label="Store color"
            />
            <Button
              size="sm"
              onClick={async () => {
                if (!storeName.trim()) return
                await addStore(storeName.trim(), storeType, storeColor)
                setStoreName('')
              }}
            >
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Categories</h2>
          </div>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {categories.map((category) => (
              <li key={category.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: category.color }} />
                  {category.name}
                </span>
                <button
                  type="button"
                  onClick={() => void deleteCategory(category.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-500"
                  aria-label="Delete category"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <Field label="New category" className="flex-1">
              <Input value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Category name" />
            </Field>
            <input
              type="color"
              value={categoryColor}
              onChange={(e) => setCategoryColor(e.target.value)}
              className="h-10 w-10 rounded-lg border border-slate-300 bg-transparent dark:border-slate-700"
              aria-label="Category color"
            />
            <Button
              size="sm"
              onClick={async () => {
                if (!categoryName.trim()) return
                await addCategory(categoryName.trim(), categoryColor)
                setCategoryName('')
              }}
            >
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </Card>
      </div>

      <p className="text-center text-xs text-slate-400 dark:text-slate-600">
        CartCycle stores everything locally in this browser. Use Backup JSON before clearing site data.
      </p>
    </div>
  )
}
