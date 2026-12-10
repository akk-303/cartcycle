export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/[^0-9.]/g, '')
  if (!cleaned) return null
  const value = Number(cleaned)
  if (!Number.isFinite(value)) return null
  return Math.round(value * 100)
}

export function centsToInput(cents: number | null | undefined): string {
  if (cents == null) return ''
  return (cents / 100).toFixed(2)
}

export function formatMoney(cents: number | null | undefined, symbol = '৳'): string {
  const value = (cents || 0) / 100
  const formatted = value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${symbol}${formatted}`
}

export function formatMoneyShort(cents: number | null | undefined, symbol = '৳'): string {
  const value = (cents || 0) / 100
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 10_000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}K`
  return formatMoney(cents, symbol)
}

export function parseQty(input: string): number | null {
  const cleaned = input.replace(/[^0-9.]/g, '')
  if (!cleaned) return null
  const value = Number(cleaned)
  if (!Number.isFinite(value) || value < 0) return null
  return value
}

export function formatQty(qty: number | null | undefined, unit = ''): string {
  if (qty == null || !Number.isFinite(qty)) return `0${unit ? ` ${unit}` : ''}`
  const text = Number.isInteger(qty) ? String(qty) : qty.toFixed(2).replace(/\.?0+$/, '')
  return unit ? `${text} ${unit}` : text
}

export function percent(part: number, total: number): number {
  if (!total) return 0
  return Math.round((part / total) * 100)
}
