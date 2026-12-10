import Dexie, { type Table } from 'dexie'
import type {
  Category,
  Cycle,
  CycleItem,
  PantryItem,
  Settings,
  Store,
  Template,
  WasteLog,
} from '../types'

export class CartCycleDB extends Dexie {
  stores!: Table<Store, string>
  categories!: Table<Category, string>
  templates!: Table<Template, string>
  cycles!: Table<Cycle, string>
  items!: Table<CycleItem, string>
  pantry!: Table<PantryItem, string>
  waste!: Table<WasteLog, string>
  settings!: Table<Settings, string>

  constructor() {
    super('cartcycle')
    this.version(1).stores({
      stores: 'id, name',
      categories: 'id, sortOrder',
      templates: 'id, cadence, categoryId, active',
      cycles: 'id, [type+periodKey], periodKey, status',
      items: 'id, cycleId, checked',
      pantry: 'id, name',
      waste: 'id, loggedAt',
      settings: 'id',
    })
  }
}

export const db = new CartCycleDB()
