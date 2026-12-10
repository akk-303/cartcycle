import type { Backup } from '../types'

function cell(value: unknown): string {
  const text = value == null ? '' : String(value)
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export function toCSV(rows: Array<Record<string, unknown>>): string {
  if (rows.length === 0) return ''
  const headers = Object.keys(rows[0])
  const lines = [
    headers.map(cell).join(','),
    ...rows.map((row) => headers.map((header) => cell(row[header])).join(',')),
  ]
  return `\uFEFF${lines.join('\r\n')}`
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function downloadCSV(filename: string, rows: Array<Record<string, unknown>>): void {
  downloadFile(filename, toCSV(rows), 'text/csv;charset=utf-8')
}

export function downloadJSON(filename: string, data: unknown): void {
  downloadFile(filename, JSON.stringify(data, null, 2), 'application/json')
}

export function downloadBackup(backup: Backup): void {
  const stamp = new Date().toISOString().slice(0, 10)
  downloadJSON(`cartcycle-backup-${stamp}.json`, backup)
}
