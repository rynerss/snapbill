export type PaymentMethod = 'cash' | 'bank_transfer' | 'card' | 'paypal' | 'other'

export interface InvoiceItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
}

export interface Payment {
  id: string
  receiptNumber: string
  paidAt: string // ISO date yyyy-mm-dd
  method: PaymentMethod
  amount: number
  balanceAfter: number
  reference?: string
  internalNote?: string
  createdAt: string // ISO timestamp
}

export type InvoiceStatus = 'unpaid' | 'partially_paid' | 'paid'

export interface Invoice {
  id: string
  number: string
  issueDate: string
  dueDate: string
  currency: string
  taxRate: number // percent, e.g. 10 = 10%
  clientName: string
  clientEmail: string
  clientAddress: string
  businessName: string
  businessEmail: string
  businessAddress: string
  logoDataUrl?: string
  accent: string
  notes: string
  items: InvoiceItem[]
  payments: Payment[]
  createdAt: string
  updatedAt: string
}

export interface Settings {
  businessName: string
  businessEmail: string
  businessAddress: string
  logoDataUrl?: string
  accent: string
  currency: string
  defaultTaxRate: number // percent
  paymentTermDays: number
  defaultNotes: string
  nextInvoiceNumber: number
  nextReceiptNumber: number
}

export type DocKind = 'invoice' | 'receipt'

export interface SharedPayload {
  v: 1
  kind: DocKind
  invoice: Invoice
  paymentId?: string
}
