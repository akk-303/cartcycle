export type Cadence = 'monthly' | 'weekly'
export type CycleStatus = 'planning' | 'active' | 'completed'

export interface Store {
  id: string
  name: string
  type: 'supermarket' | 'wet_market' | 'online' | 'other'
  color: string
}

export interface Category {
  id: string
  name: string
  color: string
  sortOrder: number
}

export interface Template {
  id: string
  name: string
  categoryId: string | null
  unit: string
  cadence: Cadence
  defaultQty: number
  defaultPriceCents: number | null
  storeId: string | null
  active: boolean
  sortOrder: number
  notes?: string
  createdAt: number
  updatedAt: number
}

export interface Cycle {
  id: string
  type: Cadence
  periodKey: string
  status: CycleStatus
  budgetCents: number | null
  startsAt: string
  endsAt: string
  createdAt: number
  completedAt: number | null
}

export interface CycleItem {
  id: string
  cycleId: string
  templateId: string | null
  name: string
  categoryId: string | null
  unit: string
  plannedQty: number
  plannedPriceCents: number | null
  actualQty: number | null
  actualPriceCents: number | null
  actualStoreId: string | null
  checked: boolean
  checkedAt: number | null
  notes?: string
  sortOrder: number
}

export interface PantryItem {
  id: string
  name: string
  unit: string
  qtyOnHand: number
  minThreshold: number | null
  location: string
  expiresAt: string | null
  updatedAt: number
}

export interface WasteLog {
  id: string
  name: string
  qtyWasted: number
  unit: string
  reason: 'spoiled' | 'expired' | 'damaged' | 'other'
  costCents: number | null
  loggedAt: number
}

export interface Settings {
  id: 'app'
  currency: string
  locale: string
  monthlyBudgetCents: number | null
  weeklyBudgetCents: number | null
  theme: 'dark' | 'light'
}

export interface Backup {
  app: 'cartcycle'
  version: 1
  exportedAt: string
  data: {
    stores: Store[]
    categories: Category[]
    templates: Template[]
    cycles: Cycle[]
    items: CycleItem[]
    pantry: PantryItem[]
    waste: WasteLog[]
    settings: Settings
  }
}

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  currency: '৳',
  locale: 'en-BD',
  monthlyBudgetCents: null,
  weeklyBudgetCents: null,
  theme: 'dark',
}

export const UNITS = ['kg', 'g', 'pcs', 'bundles', 'liters', 'ml', 'packs', 'boxes', 'bottles']

export const MONTHLY_UNITS = ['kg', 'g', 'liters', 'ml', 'pcs', 'packs', 'boxes', 'bottles']
export const WEEKLY_UNITS = ['kg', 'g', 'bundles', 'pcs']
