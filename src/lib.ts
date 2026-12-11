import LZString from 'lz-string'
import type { DocKind, Invoice, InvoiceItem, InvoiceStatus, PaymentMethod, Settings, SharedPayload } from './types'

export const SETTINGS_KEY = 'snapbill.settings.v1'
export const INVOICES_KEY = 'snapbill.invoices.v1'

// Pre-rename storage keys — migrated once on first load under the SnapBill name.
const LEGACY_SETTINGS_KEY = 'inovice.settings.v1'
const LEGACY_INVOICES_KEY = 'inovice.invoices.v1'

export function migrateLegacyStorage(): void {
  try {
    const pairs: [string, string][] = [
      [LEGACY_SETTINGS_KEY, SETTINGS_KEY],
      [LEGACY_INVOICES_KEY, INVOICES_KEY],
    ]
    for (const [from, to] of pairs) {
      const val = localStorage.getItem(from)
      if (val !== null && localStorage.getItem(to) === null) {
        localStorage.setItem(to, val)
        localStorage.removeItem(from)
      }
    }
  } catch {
    // storage unavailable (private mode etc.) — app falls back to defaults
  }
}

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'NGN', 'AED', 'SGD', 'MYR', 'IDR', 'PHP', 'THB', 'VND', 'KES', 'ZAR', 'GHS'] as const

export const LOGO_SRC = `${import.meta.env?.BASE_URL || '/'}logo.png`
export const HOME_SEEN_KEY = 'snapbill.homeSeen'

/** True when the user has real data worth skipping the landing page for. */
export function hasMeaningfulData(invoices: Invoice[], settings: Settings): boolean {
  if (settings.businessName.trim() || settings.logoDataUrl) return true
  return invoices.some(
    (inv) =>
      inv.clientName.trim() !== '' ||
      inv.payments.length > 0 ||
      inv.items.some((it) => it.description.trim() !== '' || it.unitPrice > 0),
  )
}

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer',
  card: 'Card',
  paypal: 'PayPal',
  other: 'Other',
}

export const ACCENT_PRESETS = ['#315CFF', '#FF6A5F', '#0E9F7A', '#7C4DFF', '#E8890C', '#0B7285', '#101A2B']

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36)
}

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

export function formatDate(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso + 'T12:00:00')
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount || 0)
  } catch {
    return `${currency} ${(amount || 0).toFixed(2)}`
  }
}

export function formatInvoiceNumber(n: number): string {
  return `INV-${String(n).padStart(3, '0')}`
}

export function formatReceiptNumber(n: number): string {
  return `RCT-${String(n).padStart(3, '0')}`
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export interface Totals {
  subtotal: number
  tax: number
  total: number
  paid: number
  balance: number
  status: InvoiceStatus
}

export function calcTotals(inv: Invoice): Totals {
  const subtotal = round2(inv.items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0))
  const tax = round2((subtotal * (Number(inv.taxRate) || 0)) / 100)
  const total = round2(subtotal + tax)
  const paid = round2(inv.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0))
  const balance = round2(total - paid)
  const status: InvoiceStatus = paid <= 0 ? 'unpaid' : balance <= 0.005 ? 'paid' : 'partially_paid'
  return { subtotal, tax, total, paid, balance: Math.max(balance, 0) === 0 ? 0 : balance, status }
}

export type UrgencyTone = 'overdue' | 'today' | 'soon' | 'ok' | 'paid'

export function dueInfo(inv: Invoice): { label: string; tone: UrgencyTone } {
  const { status } = calcTotals(inv)
  if (status === 'paid') return { label: 'Paid in full', tone: 'paid' }
  const due = new Date(inv.dueDate + 'T12:00:00')
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diff = Math.round((due.getTime() - today.getTime()) / 86400000)
  if (Number.isNaN(diff)) return { label: 'No due date', tone: 'ok' }
  if (diff < 0) return { label: diff === -1 ? 'Overdue by 1 day' : `Overdue by ${-diff} days`, tone: 'overdue' }
  if (diff === 0) return { label: 'Due today', tone: 'today' }
  if (diff === 1) return { label: 'Due tomorrow', tone: 'soon' }
  if (diff <= 7) return { label: `Due in ${diff} days`, tone: 'soon' }
  return { label: `Due ${formatDate(inv.dueDate)}`, tone: 'ok' }
}

export function emptyItem(description = ''): InvoiceItem {
  return { id: uid(), description, quantity: 1, unitPrice: 0 }
}

export function defaultSettings(): Settings {
  return {
    businessName: '',
    businessEmail: '',
    businessAddress: '',
    accent: '#315CFF',
    currency: 'USD',
    defaultTaxRate: 0,
    paymentTermDays: 14,
    defaultNotes: 'Payment due within 14 days. Thank you for your business.',
    nextInvoiceNumber: 1,
    nextReceiptNumber: 1,
  }
}

export function createInvoiceFromSettings(s: Settings, number: number): Invoice {
  const now = new Date().toISOString()
  const issue = todayISO()
  return {
    id: uid(),
    number: formatInvoiceNumber(number),
    issueDate: issue,
    dueDate: addDaysISO(issue, s.paymentTermDays || 0),
    currency: s.currency || 'USD',
    taxRate: s.defaultTaxRate || 0,
    clientName: '',
    clientEmail: '',
    clientAddress: '',
    businessName: s.businessName || '',
    businessEmail: s.businessEmail || '',
    businessAddress: s.businessAddress || '',
    logoDataUrl: s.logoDataUrl,
    accent: s.accent || '#315CFF',
    notes: s.defaultNotes || '',
    items: [emptyItem()],
    payments: [],
    createdAt: now,
    updatedAt: now,
  }
}

export function duplicateInvoiceOf(inv: Invoice, s: Settings, number: number): Invoice {
  const now = new Date().toISOString()
  const issue = todayISO()
  return {
    ...inv,
    id: uid(),
    number: formatInvoiceNumber(number),
    issueDate: issue,
    dueDate: addDaysISO(issue, s.paymentTermDays || 14),
    payments: [],
    items: inv.items.map((it) => ({ ...it, id: uid() })),
    createdAt: now,
    updatedAt: now,
  }
}

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return { ...fallback, ...(JSON.parse(raw) as T) }
  } catch {
    return fallback
  }
}

export function saveJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full (e.g. large logo) — fail quietly, app still works in-memory
  }
}

/** Recompute each payment's balanceAfter in creation order. */
export function recomputeBalances(inv: Invoice): Invoice['payments'] {
  const { total } = calcTotals({ ...inv, payments: [] })
  let remaining = total
  return inv.payments.map((p) => {
    remaining = round2(remaining - (Number(p.amount) || 0))
    return { ...p, balanceAfter: Math.max(remaining, 0) }
  })
}

export function balanceAfterPayment(inv: Invoice, paymentId: string): number {
  const { total } = calcTotals(inv)
  let remaining = total
  for (const p of inv.payments) {
    remaining = round2(remaining - (Number(p.amount) || 0))
    if (p.id === paymentId) return Math.max(remaining, 0)
  }
  return Math.max(remaining, 0)
}

// ---------- Portable share links (data in the URL fragment, no backend) ----------

export function encodeShare(payload: SharedPayload): string {
  const stripped: SharedPayload = {
    ...payload,
    invoice: { ...payload.invoice, logoDataUrl: undefined },
  }
  return LZString.compressToEncodedURIComponent(JSON.stringify(stripped))
}

export function decodeShare(token: string): SharedPayload | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(token)
    if (!json) return null
    const parsed = JSON.parse(json) as SharedPayload
    if (parsed.v !== 1 || !parsed.invoice || !parsed.invoice.id) return null
    return parsed
  } catch {
    return null
  }
}

export function shareUrlFor(kind: DocKind, invoice: Invoice, paymentId?: string): string {
  const token = encodeShare({ v: 1, kind, invoice, paymentId })
  const base = window.location.href.split('#')[0]
  return `${base}#/s/${token}`
}

export function sharedFromHash(): SharedPayload | null {
  const m = window.location.hash.match(/#\/s\/(.+)$/)
  return m ? decodeShare(m[1]) : null
}

export function fileNameFor(kind: DocKind, invoice: Invoice, receiptNumber?: string): string {
  return kind === 'receipt' ? `${receiptNumber || 'receipt'}.pdf` : `${invoice.number || 'invoice'}.pdf`
}

export function statusLabel(status: InvoiceStatus): string {
  return status === 'paid' ? 'Paid' : status === 'partially_paid' ? 'Partially paid' : 'Unpaid'
}
