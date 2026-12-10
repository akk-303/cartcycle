import type { Category, Store, Template } from '../types'

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-veg', name: 'Vegetables', color: '#22c55e', sortOrder: 1 },
  { id: 'cat-fruit', name: 'Fruits', color: '#f97316', sortOrder: 2 },
  { id: 'cat-meat', name: 'Meat & Fish', color: '#ef4444', sortOrder: 3 },
  { id: 'cat-dairy', name: 'Dairy & Eggs', color: '#eab308', sortOrder: 4 },
  { id: 'cat-pantry', name: 'Pantry Staples', color: '#a855f7', sortOrder: 5 },
  { id: 'cat-snacks', name: 'Snacks', color: '#ec4899', sortOrder: 6 },
  { id: 'cat-drinks', name: 'Beverages', color: '#06b6d4', sortOrder: 7 },
  { id: 'cat-clean', name: 'Cleaning', color: '#3b82f6', sortOrder: 8 },
  { id: 'cat-care', name: 'Personal Care', color: '#14b8a6', sortOrder: 9 },
  { id: 'cat-other', name: 'Other', color: '#64748b', sortOrder: 10 },
]

export const DEFAULT_STORES: Store[] = [
  { id: 'store-super', name: 'Local Supermarket', type: 'supermarket', color: '#3b82f6' },
  { id: 'store-wet', name: 'Wet Market', type: 'wet_market', color: '#22c55e' },
  { id: 'store-online', name: 'Online Grocery', type: 'online', color: '#a855f7' },
]

interface DemoSeed {
  name: string
  categoryId: string
  unit: string
  cadence: 'monthly' | 'weekly'
  qty: number
  price: number
  storeId: string
}

export const DEMO_TEMPLATES: DemoSeed[] = [
  { name: 'Basmati Rice', categoryId: 'cat-pantry', unit: 'kg', cadence: 'monthly', qty: 10, price: 95, storeId: 'store-super' },
  { name: 'Soybean Oil', categoryId: 'cat-pantry', unit: 'liters', cadence: 'monthly', qty: 5, price: 180, storeId: 'store-super' },
  { name: 'Red Lentils', categoryId: 'cat-pantry', unit: 'kg', cadence: 'monthly', qty: 2, price: 140, storeId: 'store-super' },
  { name: 'Wheat Flour', categoryId: 'cat-pantry', unit: 'kg', cadence: 'monthly', qty: 5, price: 65, storeId: 'store-super' },
  { name: 'Sugar', categoryId: 'cat-pantry', unit: 'kg', cadence: 'monthly', qty: 2, price: 120, storeId: 'store-super' },
  { name: 'Salt', categoryId: 'cat-pantry', unit: 'kg', cadence: 'monthly', qty: 1, price: 40, storeId: 'store-super' },
  { name: 'Milk Powder', categoryId: 'cat-dairy', unit: 'packs', cadence: 'monthly', qty: 2, price: 780, storeId: 'store-super' },
  { name: 'Eggs', categoryId: 'cat-dairy', unit: 'pcs', cadence: 'weekly', qty: 30, price: 12, storeId: 'store-wet' },
  { name: 'Chicken', categoryId: 'cat-meat', unit: 'kg', cadence: 'weekly', qty: 2, price: 210, storeId: 'store-wet' },
  { name: 'Rui Fish', categoryId: 'cat-meat', unit: 'kg', cadence: 'weekly', qty: 1.5, price: 340, storeId: 'store-wet' },
  { name: 'Onion', categoryId: 'cat-veg', unit: 'kg', cadence: 'weekly', qty: 2, price: 60, storeId: 'store-wet' },
  { name: 'Potato', categoryId: 'cat-veg', unit: 'kg', cadence: 'weekly', qty: 3, price: 35, storeId: 'store-wet' },
  { name: 'Tomato', categoryId: 'cat-veg', unit: 'kg', cadence: 'weekly', qty: 1, price: 70, storeId: 'store-wet' },
  { name: 'Garlic', categoryId: 'cat-veg', unit: 'g', cadence: 'weekly', qty: 250, price: 0.3, storeId: 'store-wet' },
  { name: 'Ginger', categoryId: 'cat-veg', unit: 'g', cadence: 'weekly', qty: 250, price: 0.25, storeId: 'store-wet' },
  { name: 'Green Chili', categoryId: 'cat-veg', unit: 'g', cadence: 'weekly', qty: 200, price: 0.2, storeId: 'store-wet' },
  { name: 'Spinach', categoryId: 'cat-veg', unit: 'bundles', cadence: 'weekly', qty: 3, price: 20, storeId: 'store-wet' },
  { name: 'Coriander', categoryId: 'cat-veg', unit: 'bundles', cadence: 'weekly', qty: 2, price: 15, storeId: 'store-wet' },
  { name: 'Banana', categoryId: 'cat-fruit', unit: 'pcs', cadence: 'weekly', qty: 12, price: 12, storeId: 'store-wet' },
  { name: 'Apples', categoryId: 'cat-fruit', unit: 'kg', cadence: 'weekly', qty: 1, price: 220, storeId: 'store-super' },
  { name: 'Tea', categoryId: 'cat-drinks', unit: 'packs', cadence: 'monthly', qty: 2, price: 210, storeId: 'store-super' },
  { name: 'Biscuits', categoryId: 'cat-snacks', unit: 'packs', cadence: 'monthly', qty: 4, price: 60, storeId: 'store-super' },
  { name: 'Detergent', categoryId: 'cat-clean', unit: 'packs', cadence: 'monthly', qty: 2, price: 240, storeId: 'store-super' },
  { name: 'Dish Soap', categoryId: 'cat-clean', unit: 'bottles', cadence: 'monthly', qty: 2, price: 150, storeId: 'store-super' },
  { name: 'Toothpaste', categoryId: 'cat-care', unit: 'pcs', cadence: 'monthly', qty: 2, price: 130, storeId: 'store-super' },
  { name: 'Toilet Paper', categoryId: 'cat-care', unit: 'packs', cadence: 'monthly', qty: 3, price: 90, storeId: 'store-super' },
  { name: 'Beef', categoryId: 'cat-meat', unit: 'kg', cadence: 'weekly', qty: 1, price: 750, storeId: 'store-wet' },
  { name: 'Yogurt', categoryId: 'cat-dairy', unit: 'pcs', cadence: 'weekly', qty: 4, price: 45, storeId: 'store-super' },
]

export function templateFromSeed(seed: DemoSeed, index: number): Template {
  const now = Date.now()
  return {
    id: `tpl-${index}-${now}`,
    name: seed.name,
    categoryId: seed.categoryId,
    unit: seed.unit,
    cadence: seed.cadence,
    defaultQty: seed.qty,
    defaultPriceCents: Math.round(seed.price * 100),
    storeId: seed.storeId,
    active: true,
    sortOrder: index,
    notes: '',
    createdAt: now,
    updatedAt: now,
  }
}
