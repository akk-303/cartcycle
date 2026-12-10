import type { Cycle, CycleItem } from '../types'

export interface CycleStats {
  spentCents: number
  plannedCents: number
  done: number
  total: number
}

export function itemSpentCents(item: CycleItem): number {
  if (!item.checked) return 0
  const qty = item.actualQty ?? item.plannedQty
  const price = item.actualPriceCents ?? item.plannedPriceCents ?? 0
  return Math.round(qty * price)
}

export function cycleStats(cycle: Cycle, items: CycleItem[]): CycleStats {
  const list = items.filter((item) => item.cycleId === cycle.id)
  const spentCents = list.reduce((sum, item) => sum + itemSpentCents(item), 0)
  const plannedCents = list.reduce(
    (sum, item) => sum + Math.round(item.plannedQty * (item.plannedPriceCents ?? 0)),
    0,
  )
  return {
    spentCents,
    plannedCents,
    done: list.filter((item) => item.checked).length,
    total: list.length,
  }
}

export function findCycle(
  cycles: Cycle[],
  type: Cycle['type'],
  key: string,
): Cycle | undefined {
  return cycles.find((cycle) => cycle.type === type && cycle.periodKey === key)
}

export interface CategoryTotal {
  name: string
  color: string
  cents: number
}

export function categoryTotals(
  items: CycleItem[],
  categories: Array<{ id: string; name: string; color: string }>,
): CategoryTotal[] {
  const map = new Map<string, number>()
  for (const item of items) {
    if (!item.checked) continue
    const key = item.categoryId ?? 'none'
    map.set(key, (map.get(key) ?? 0) + itemSpentCents(item))
  }
  return Array.from(map.entries())
    .map(([id, cents]) => {
      const category = categories.find((c) => c.id === id)
      return { name: category?.name ?? 'Uncategorised', color: category?.color ?? '#64748b', cents }
    })
    .filter((entry) => entry.cents > 0)
    .sort((a, b) => b.cents - a.cents)
}

export function totalSpentCents(items: CycleItem[]): number {
  return items.reduce((sum, item) => sum + itemSpentCents(item), 0)
}
