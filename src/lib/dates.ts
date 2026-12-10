import { addDays, endOfMonth, format, parseISO } from 'date-fns'
import type { Cadence } from '../types'

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

export function monthKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM')
}

export function monthLabel(key: string): string {
  return format(parseISO(`${key}-01`), 'MMMM yyyy')
}

export function monthBounds(key: string): { start: string; end: string } {
  const start = parseISO(`${key}-01`)
  return { start: format(start, 'yyyy-MM-dd'), end: format(endOfMonth(start), 'yyyy-MM-dd') }
}

// Shops start on Friday
export function weekStart(date: Date = new Date()): Date {
  const since = (date.getDay() - 5 + 7) % 7
  const start = new Date(date)
  start.setDate(date.getDate() - since)
  start.setHours(0, 0, 0, 0)
  return start
}

export function weekKey(date: Date = new Date()): string {
  return format(weekStart(date), 'yyyy-MM-dd')
}

export function weekLabel(key: string): string {
  const start = parseISO(key)
  const end = addDays(start, 6)
  return `${format(start, 'd MMM')} – ${format(end, 'd MMM yyyy')}`
}

export function weekBounds(key: string): { start: string; end: string } {
  const start = parseISO(key)
  return { start: format(start, 'yyyy-MM-dd'), end: format(addDays(start, 6), 'yyyy-MM-dd') }
}

export function currentPeriodKey(type: Cadence): string {
  return type === 'monthly' ? monthKey() : weekKey()
}

export function periodBounds(type: Cadence, key: string): { start: string; end: string } {
  return type === 'monthly' ? monthBounds(key) : weekBounds(key)
}

export function periodLabel(type: Cadence, key: string): string {
  return type === 'monthly' ? monthLabel(key) : weekLabel(key)
}

export function formatDate(value: string | number | Date): string {
  return format(new Date(value), 'd MMM yyyy')
}

export function formatDateTime(value: string | number | Date): string {
  return format(new Date(value), 'd MMM, HH:mm')
}

export function lastMonthKeys(count: number): string[] {
  const keys: string[] = []
  const now = new Date()
  for (let i = count - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    keys.push(format(date, 'yyyy-MM'))
  }
  return keys
}

export function daysUntil(dateISO: string): number {
  const target = parseISO(dateISO)
  const now = new Date()
  return Math.ceil((target.getTime() - now.getTime()) / 86_400_000)
}
