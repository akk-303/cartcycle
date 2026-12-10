import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { subMonths } from 'date-fns'
import { db } from '../db/db'
import { DEFAULT_CATEGORIES, DEFAULT_STORES, DEMO_TEMPLATES, templateFromSeed } from './seed'
import {
  DEFAULT_SETTINGS,
  type Backup,
  type Cadence,
  type Category,
  type Cycle,
  type CycleItem,
  type CycleStatus,
  type PantryItem,
  type Settings,
  type Store,
  type Template,
  type WasteLog,
} from '../types'
import { newId } from '../lib/id'
import { currentPeriodKey, monthKey, periodBounds, weekKey } from '../lib/dates'

export type TemplateInput = Omit<Template, 'id' | 'createdAt' | 'updatedAt'>
export type PantryInput = Omit<PantryItem, 'id' | 'updatedAt'>
export type WasteInput = Omit<WasteLog, 'id' | 'loggedAt'>

interface DataContextValue {
  stores: Store[]
  categories: Category[]
  templates: Template[]
  cycles: Cycle[]
  items: CycleItem[]
  pantry: PantryItem[]
  waste: WasteLog[]
  settings: Settings
  loading: boolean
  error: string | null
  addTemplate: (input: TemplateInput) => Promise<void>
  updateTemplate: (id: string, input: TemplateInput) => Promise<void>
  deleteTemplate: (id: string) => Promise<void>
  populateCurrent: () => Promise<void>
  addAdHocItem: (cycleId: string, input: Omit<CycleItem, 'id' | 'cycleId' | 'checked' | 'checkedAt' | 'sortOrder'>) => Promise<void>
  updateItem: (id: string, patch: Partial<CycleItem>) => Promise<void>
  toggleItem: (id: string) => Promise<void>
  deleteItem: (id: string) => Promise<void>
  completeCycle: (id: string) => Promise<void>
  reopenCycle: (id: string) => Promise<void>
  deleteCycle: (id: string) => Promise<void>
  saveSettings: (patch: Partial<Settings>) => Promise<void>
  addPantry: (input: PantryInput) => Promise<void>
  updatePantry: (id: string, patch: Partial<PantryItem>) => Promise<void>
  deletePantry: (id: string) => Promise<void>
  addWaste: (input: WasteInput) => Promise<void>
  addStore: (name: string, type: Store['type'], color: string) => Promise<void>
  deleteStore: (id: string) => Promise<void>
  addCategory: (name: string, color: string) => Promise<void>
  deleteCategory: (id: string) => Promise<void>
  loadDemo: () => Promise<void>
  clearAll: () => Promise<void>
  restore: (backup: Backup) => Promise<void>
  refresh: () => Promise<void>
}

const DataContext = createContext<DataContextValue | null>(null)

async function readSettings(): Promise<Settings> {
  return (await db.settings.get('app')) ?? DEFAULT_SETTINGS
}

async function ensureSeed(): Promise<void> {
  if ((await db.categories.count()) === 0) {
    await db.categories.bulkPut(DEFAULT_CATEGORIES)
  }
  if ((await db.stores.count()) === 0) {
    await db.stores.bulkPut(DEFAULT_STORES)
  }
  if (!(await db.settings.get('app'))) {
    await db.settings.put(DEFAULT_SETTINGS)
  }
}

function makeItem(cycleId: string, template: Template, index: number): CycleItem {
  return {
    id: newId(),
    cycleId,
    templateId: template.id,
    name: template.name,
    categoryId: template.categoryId,
    unit: template.unit,
    plannedQty: template.defaultQty,
    plannedPriceCents: template.defaultPriceCents,
    actualQty: null,
    actualPriceCents: null,
    actualStoreId: template.storeId,
    checked: false,
    checkedAt: null,
    notes: '',
    sortOrder: index,
  }
}

async function createCycle(
  type: Cadence,
  key: string,
  status: CycleStatus,
  budgetCents: number | null,
): Promise<Cycle> {
  const existing = await db.cycles.where('[type+periodKey]').equals([type, key]).first()
  if (existing) return existing
  const bounds = periodBounds(type, key)
  const cycle: Cycle = {
    id: newId(),
    type,
    periodKey: key,
    status,
    budgetCents,
    startsAt: bounds.start,
    endsAt: bounds.end,
    createdAt: Date.now(),
    completedAt: status === 'completed' ? Date.now() : null,
  }
  await db.cycles.add(cycle)
  return cycle
}

async function populateCycle(cycle: Cycle): Promise<void> {
  const templates = (
    await db.templates.where('cadence').equals(cycle.type).toArray()
  ).filter((template) => template.active)
  const existing = await db.items.where('cycleId').equals(cycle.id).toArray()
  const existingIds = new Set(existing.map((item) => item.templateId).filter(Boolean))
  const additions = templates
    .filter((template) => !existingIds.has(template.id))
    .map((template, index) => makeItem(cycle.id, template, template.sortOrder ?? index))
  if (additions.length > 0) {
    await db.items.bulkAdd(additions)
  }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [stores, setStores] = useState<Store[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [items, setItems] = useState<CycleItem[]>([])
  const [pantry, setPantry] = useState<PantryItem[]>([])
  const [waste, setWaste] = useState<WasteLog[]>([])
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const [nextStores, nextCategories, nextTemplates, nextCycles, nextItems, nextPantry, nextWaste, nextSettings] =
      await Promise.all([
        db.stores.toArray(),
        db.categories.orderBy('sortOrder').toArray(),
        db.templates.toArray(),
        db.cycles.toArray(),
        db.items.toArray(),
        db.pantry.toArray(),
        db.waste.orderBy('loggedAt').reverse().toArray(),
        readSettings(),
      ])
    setStores(nextStores)
    setCategories(nextCategories)
    setTemplates(nextTemplates.sort((a, b) => a.sortOrder - b.sortOrder))
    setCycles(nextCycles.sort((a, b) => b.periodKey.localeCompare(a.periodKey)))
    setItems(nextItems)
    setPantry(nextPantry.sort((a, b) => b.updatedAt - a.updatedAt))
    setWaste(nextWaste)
    setSettings(nextSettings)
  }, [])

  const ensureCurrentCycles = useCallback(async () => {
    const current = await readSettings()

    for (const type of ['monthly', 'weekly'] as Cadence[]) {
      const key = currentPeriodKey(type)
      const active = await db.cycles.where('status').equals('active').toArray()
      for (const cycle of active) {
        if (cycle.type === type && cycle.periodKey !== key) {
          await db.cycles.update(cycle.id, { status: 'completed', completedAt: Date.now() })
        }
      }
      const cycle = await createCycle(
        type,
        key,
        'active',
        type === 'monthly' ? current.monthlyBudgetCents : current.weeklyBudgetCents,
      )
      await populateCycle(cycle)
    }
  }, [])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        await ensureSeed()
        await ensureCurrentCycles()
        await refresh()
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [ensureCurrentCycles, refresh])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', settings.theme === 'dark')
    root.style.colorScheme = settings.theme
  }, [settings.theme])

  const addTemplate = useCallback(
    async (input: TemplateInput) => {
      const now = Date.now()
      await db.templates.add({ ...input, id: newId(), createdAt: now, updatedAt: now })
      await ensureCurrentCycles()
      await refresh()
    },
    [ensureCurrentCycles, refresh],
  )

  const updateTemplate = useCallback(
    async (id: string, input: TemplateInput) => {
      await db.templates.update(id, { ...input, updatedAt: Date.now() })
      await refresh()
    },
    [refresh],
  )

  const deleteTemplate = useCallback(
    async (id: string) => {
      await db.templates.delete(id)
      await refresh()
    },
    [refresh],
  )

  const populateCurrent = useCallback(async () => {
    await ensureCurrentCycles()
    await refresh()
  }, [ensureCurrentCycles, refresh])

  const addAdHocItem = useCallback(
    async (
      cycleId: string,
      input: Omit<CycleItem, 'id' | 'cycleId' | 'checked' | 'checkedAt' | 'sortOrder'>,
    ) => {
      const count = await db.items.where('cycleId').equals(cycleId).count()
      await db.items.add({
        ...input,
        id: newId(),
        cycleId,
        checked: false,
        checkedAt: null,
        sortOrder: count,
      })
      await refresh()
    },
    [refresh],
  )

  const updateItem = useCallback(
    async (id: string, patch: Partial<CycleItem>) => {
      await db.items.update(id, patch)
      await refresh()
    },
    [refresh],
  )

  const toggleItem = useCallback(
    async (id: string) => {
      const item = await db.items.get(id)
      if (!item) return
      if (item.checked) {
        await db.items.update(id, { checked: false, checkedAt: null })
      } else {
        await db.items.update(id, {
          checked: true,
          checkedAt: Date.now(),
          actualQty: item.actualQty ?? item.plannedQty,
          actualPriceCents: item.actualPriceCents ?? item.plannedPriceCents,
        })
      }
      await refresh()
    },
    [refresh],
  )

  const deleteItem = useCallback(
    async (id: string) => {
      await db.items.delete(id)
      await refresh()
    },
    [refresh],
  )

  const completeCycle = useCallback(
    async (id: string) => {
      await db.cycles.update(id, { status: 'completed', completedAt: Date.now() })
      await refresh()
    },
    [refresh],
  )

  const reopenCycle = useCallback(
    async (id: string) => {
      await db.cycles.update(id, { status: 'active', completedAt: null })
      await refresh()
    },
    [refresh],
  )

  const deleteCycle = useCallback(
    async (id: string) => {
      await db.items.where('cycleId').equals(id).delete()
      await db.cycles.delete(id)
      await refresh()
    },
    [refresh],
  )

  const saveSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...(await readSettings()), ...patch, id: 'app' as const }
      await db.settings.put(next)
      setSettings(next)
    },
    [],
  )

  const addPantry = useCallback(
    async (input: PantryInput) => {
      await db.pantry.add({ ...input, id: newId(), updatedAt: Date.now() })
      await refresh()
    },
    [refresh],
  )

  const updatePantry = useCallback(
    async (id: string, patch: Partial<PantryItem>) => {
      await db.pantry.update(id, { ...patch, updatedAt: Date.now() })
      await refresh()
    },
    [refresh],
  )

  const deletePantry = useCallback(
    async (id: string) => {
      await db.pantry.delete(id)
      await refresh()
    },
    [refresh],
  )

  const addWaste = useCallback(
    async (input: WasteInput) => {
      await db.waste.add({ ...input, id: newId(), loggedAt: Date.now() })
      await refresh()
    },
    [refresh],
  )

  const addStore = useCallback(
    async (name: string, type: Store['type'], color: string) => {
      await db.stores.add({ id: newId(), name, type, color })
      await refresh()
    },
    [refresh],
  )

  const deleteStore = useCallback(
    async (id: string) => {
      await db.stores.delete(id)
      await refresh()
    },
    [refresh],
  )

  const addCategory = useCallback(
    async (name: string, color: string) => {
      const maxOrder = categories.reduce((max, c) => Math.max(max, c.sortOrder), 0)
      await db.categories.add({ id: newId(), name, color, sortOrder: maxOrder + 1 })
      await refresh()
    },
    [categories, refresh],
  )

  const deleteCategory = useCallback(
    async (id: string) => {
      await db.categories.delete(id)
      await refresh()
    },
    [refresh],
  )

  const loadDemo = useCallback(async () => {
    await db.transaction(
      'rw',
      [db.stores, db.categories, db.templates, db.cycles, db.items, db.pantry, db.waste, db.settings],
      async () => {
        await Promise.all([
          db.stores.clear(),
          db.categories.clear(),
          db.templates.clear(),
          db.cycles.clear(),
          db.items.clear(),
          db.pantry.clear(),
          db.waste.clear(),
        ])
        await db.categories.bulkPut(DEFAULT_CATEGORIES)
        await db.stores.bulkPut(DEFAULT_STORES)
        const demo = DEMO_TEMPLATES.map(templateFromSeed)
        await db.templates.bulkPut(demo)
        await db.settings.put({
          ...DEFAULT_SETTINGS,
          monthlyBudgetCents: 1_500_000,
          weeklyBudgetCents: 450_000,
        })

        const build = async (
          type: Cadence,
          key: string,
          status: CycleStatus,
          budgetCents: number,
          checkRatio: number,
        ) => {
          const bounds = periodBounds(type, key)
          const cycle: Cycle = {
            id: newId(),
            type,
            periodKey: key,
            status,
            budgetCents,
            startsAt: bounds.start,
            endsAt: bounds.end,
            createdAt: Date.now(),
            completedAt: status === 'completed' ? Date.now() : null,
          }
          await db.cycles.add(cycle)
          const list = demo.filter((template) => template.cadence === type)
          const now = Date.now()
          const rows = list.map((template, index) => {
            const shouldCheck = index / Math.max(list.length, 1) < checkRatio
            return {
              ...makeItem(cycle.id, template, index),
              checked: shouldCheck,
              checkedAt: shouldCheck ? now : null,
              actualQty: shouldCheck ? template.defaultQty : null,
              actualPriceCents: shouldCheck ? template.defaultPriceCents : null,
            }
          })
          await db.items.bulkAdd(rows)
        }

        await build('monthly', monthKey(subMonths(new Date(), 1)), 'completed', 1_500_000, 1)
        await build('monthly', monthKey(), 'active', 1_500_000, 0.45)
        await build('weekly', weekKey(), 'active', 450_000, 0.6)

        await db.pantry.bulkPut([
          { id: newId(), name: 'Basmati Rice', unit: 'kg', qtyOnHand: 4, minThreshold: 3, location: 'Pantry', expiresAt: null, updatedAt: Date.now() },
          { id: newId(), name: 'Soybean Oil', unit: 'liters', qtyOnHand: 1, minThreshold: 2, location: 'Pantry', expiresAt: null, updatedAt: Date.now() },
          { id: newId(), name: 'Eggs', unit: 'pcs', qtyOnHand: 8, minThreshold: 12, location: 'Fridge', expiresAt: null, updatedAt: Date.now() },
        ])
      },
    )
    await refresh()
  }, [refresh])

  const clearAll = useCallback(async () => {
    await Promise.all([
      db.templates.clear(),
      db.cycles.clear(),
      db.items.clear(),
      db.pantry.clear(),
      db.waste.clear(),
    ])
    await db.settings.put(DEFAULT_SETTINGS)
    await ensureCurrentCycles()
    await refresh()
  }, [ensureCurrentCycles, refresh])

  const restore = useCallback(
    async (backup: Backup) => {
      if (backup.app !== 'cartcycle') throw new Error('Not a CartCycle backup')
      await db.transaction(
        'rw',
        [db.stores, db.categories, db.templates, db.cycles, db.items, db.pantry, db.waste, db.settings],
        async () => {
          await Promise.all([
            db.stores.clear(),
            db.categories.clear(),
            db.templates.clear(),
            db.cycles.clear(),
            db.items.clear(),
            db.pantry.clear(),
            db.waste.clear(),
          ])
          const data = backup.data
          if (data.stores?.length) await db.stores.bulkPut(data.stores)
          if (data.categories?.length) await db.categories.bulkPut(data.categories)
          if (data.templates?.length) await db.templates.bulkPut(data.templates)
          if (data.cycles?.length) await db.cycles.bulkPut(data.cycles)
          if (data.items?.length) await db.items.bulkPut(data.items)
          if (data.pantry?.length) await db.pantry.bulkPut(data.pantry)
          if (data.waste?.length) await db.waste.bulkPut(data.waste)
          await db.settings.put({ ...DEFAULT_SETTINGS, ...(data.settings ?? {}) })
        },
      )
      await ensureSeed()
      await refresh()
    },
    [refresh],
  )

  const value = useMemo<DataContextValue>(
    () => ({
      stores,
      categories,
      templates,
      cycles,
      items,
      pantry,
      waste,
      settings,
      loading,
      error,
      addTemplate,
      updateTemplate,
      deleteTemplate,
      populateCurrent,
      addAdHocItem,
      updateItem,
      toggleItem,
      deleteItem,
      completeCycle,
      reopenCycle,
      deleteCycle,
      saveSettings,
      addPantry,
      updatePantry,
      deletePantry,
      addWaste,
      addStore,
      deleteStore,
      addCategory,
      deleteCategory,
      loadDemo,
      clearAll,
      restore,
      refresh,
    }),
    [
      stores,
      categories,
      templates,
      cycles,
      items,
      pantry,
      waste,
      settings,
      loading,
      error,
      addTemplate,
      updateTemplate,
      deleteTemplate,
      populateCurrent,
      addAdHocItem,
      updateItem,
      toggleItem,
      deleteItem,
      completeCycle,
      reopenCycle,
      deleteCycle,
      saveSettings,
      addPantry,
      updatePantry,
      deletePantry,
      addWaste,
      addStore,
      deleteStore,
      addCategory,
      deleteCategory,
      loadDemo,
      clearAll,
      restore,
      refresh,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataContextValue {
  const context = useContext(DataContext)
  if (!context) throw new Error('useData must be used within DataProvider')
  return context
}
