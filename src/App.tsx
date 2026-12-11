import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { DocKind, Invoice, Payment, PaymentMethod, Settings, SharedPayload } from './types'
import {
  ACCENT_PRESETS,
  CURRENCIES,
  INVOICES_KEY,
  METHOD_LABELS,
  SETTINGS_KEY,
  balanceAfterPayment,
  calcTotals,
  createInvoiceFromSettings,
  dueInfo,
  duplicateInvoiceOf,
  emptyItem,
  fileNameFor,
  formatDate,
  formatInvoiceNumber,
  formatMoney,
  formatReceiptNumber,
  loadJSON,
  migrateLegacyStorage,
  recomputeBalances,
  round2,
  saveJSON,
  shareUrlFor,
  sharedFromHash,
  statusLabel,
  todayISO,
  uid,
} from './lib'
// PDF engine is lazy-loaded in exportPdf() so the phone-first app stays light.
import { NOWPAYMENTS_SUPPORT_URL, PAYSTACK_SUPPORT_URL } from './support'

const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`

/* ---------------- icons ---------------- */
function S({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}
const I = {
  plus: <S><path d="M12 5v14M5 12h14" /></S>,
  trash: <S><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" /><path d="M10 11v6M14 11v6" /></S>,
  download: <S><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 10l5 5 5-5" /><path d="M12 15V3" /></S>,
  printer: <S><path d="M6 9V3h12v6" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></S>,
  share: <S><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" /></S>,
  mail: <S><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><path d="M22 6l-10 7L2 6" /></S>,
  check: <S><path d="M20 6L9 17l-5-5" /></S>,
  x: <S><path d="M18 6L6 18M6 6l12 12" /></S>,
  copy: <S><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></S>,
  eye: <S><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></S>,
  file: <S><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" /></S>,
  clock: <S><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></S>,
  sliders: <S><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /></S>,
  receipt: <S><path d="M5 2h14v20l-2.5-1.8L14 22l-2-1.8L10 22l-2.5-1.8L5 22z" /><path d="M9 8h6M9 12h6" /></S>,
  search: <S><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></S>,
  alert: <S><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></S>,
  briefcase: <S><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></S>,
  users: <S><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></S>,
  list: <S><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></S>,
  cash: <S><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" /></S>,
  coffee: <S><path d="M18 8h1a4 4 0 0 1 0 8h-1" /><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" /><path d="M6 1v3M10 1v3M14 1v3" /></S>,
  image: <S><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></S>,
}

/* ---------------- bootstrap ---------------- */
function loadInitial(): { settings: Settings; invoices: Invoice[]; currentId: string } {
  migrateLegacyStorage()
  const settings = loadJSON<Settings>(SETTINGS_KEY, {
    businessName: '', businessEmail: '', businessAddress: '', accent: '#315CFF', currency: 'USD',
    defaultTaxRate: 0, paymentTermDays: 14,
    defaultNotes: 'Payment due within 14 days. Thank you for your business.',
    nextInvoiceNumber: 1, nextReceiptNumber: 1,
  } as Settings)
  let invoices: Invoice[] = []
  try {
    const raw = localStorage.getItem(INVOICES_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Invoice[]
      if (Array.isArray(parsed)) invoices = parsed.map((iv) => ({ ...iv, items: iv.items ?? [emptyItem()], payments: iv.payments ?? [] }))
    }
  } catch { /* start fresh */ }
  if (invoices.length === 0) {
    const n = settings.nextInvoiceNumber || 1
    const inv = createInvoiceFromSettings(settings, n)
    settings.nextInvoiceNumber = n + 1
    invoices = [inv]
  }
  return { settings, invoices, currentId: invoices[0].id }
}

async function downscaleLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = reject
      image.src = url
    })
    const max = 640
    const scale = Math.min(1, max / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('unreadable')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

/* ---------------- papers ---------------- */
function accentVar(inv: Invoice): CSSProperties {
  return { '--accent': inv.accent || '#315CFF' } as CSSProperties
}

function InvoicePaper({ inv }: { inv: Invoice }) {
  const t = calcTotals(inv)
  return (
    <div className="paper" style={accentVar(inv)}>
      <div className="paper-top">
        <div>
          {inv.logoDataUrl ? <div className="paper-logo"><img src={inv.logoDataUrl} alt="" /></div> : null}
          <div className="paper-biz">{inv.businessName || 'Your business'}</div>
          {inv.businessAddress ? <div className="paper-muted">{inv.businessAddress}</div> : null}
          {inv.businessEmail ? <div className="paper-muted">{inv.businessEmail}</div> : null}
        </div>
        <div className="paper-doctitle">
          <div className="t">Invoice</div>
          <div className="n">{inv.number}</div>
        </div>
      </div>
      <div className="paper-cols">
        <div>
          <div className="paper-label">Billed to</div>
          <div className="paper-client">{inv.clientName || 'Client name'}</div>
          {inv.clientAddress ? <div className="paper-muted" style={{ whiteSpace: 'pre-wrap' }}>{inv.clientAddress}</div> : null}
          {inv.clientEmail ? <div className="paper-muted">{inv.clientEmail}</div> : null}
        </div>
        <div className="paper-meta">
          <div className="mrow"><span className="k">Issued</span><span className="v">{formatDate(inv.issueDate)}</span></div>
          <div className="mrow"><span className="k">Due</span><span className="v">{formatDate(inv.dueDate)}</span></div>
          <div className="mrow"><span className="k">Currency</span><span className="v">{inv.currency}</span></div>
        </div>
      </div>
      <table className="paper-table">
        <thead><tr><th>Description</th><th className="r">Qty</th><th className="r">Unit price</th><th className="r">Amount</th></tr></thead>
        <tbody>
          {inv.items.map((it) => (
            <tr key={it.id}>
              <td>{it.description || 'Item'}</td>
              <td className="r">{it.quantity}</td>
              <td className="r">{formatMoney(it.unitPrice, inv.currency)}</td>
              <td className="r amt">{formatMoney(it.quantity * it.unitPrice, inv.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {t.status === 'paid' ? <div className="stamp-row"><span className="stamp stamp-paid">PAID</span></div> : t.status === 'partially_paid' ? <div className="stamp-row"><span className="stamp stamp-part">PARTLY PAID</span></div> : null}
      <div className="paper-totals">
        <div className="trow"><span>Subtotal</span><b>{formatMoney(t.subtotal, inv.currency)}</b></div>
        {t.tax > 0 ? <div className="trow"><span>Tax ({inv.taxRate}%)</span><b>{formatMoney(t.tax, inv.currency)}</b></div> : null}
        {t.paid > 0 ? <div className="trow"><span>Paid so far</span><b style={{ color: '#0e9f7a' }}>-{formatMoney(t.paid, inv.currency)}</b></div> : null}
        <div className="trow grand"><span>{t.paid > 0 ? 'Balance due' : 'Total due'}</span><b>{formatMoney(t.paid > 0 ? t.balance : t.total, inv.currency)}</b></div>
      </div>
      {inv.notes ? <div className="paper-notes">{inv.notes}</div> : null}
      <div className="paper-foot"><span>{inv.businessName || 'SnapBill'}</span><span>Created with SnapBill</span></div>
    </div>
  )
}

function ReceiptPaper({ inv, payment }: { inv: Invoice; payment: Payment }) {
  const t = calcTotals(inv)
  const balance = balanceAfterPayment(inv, payment.id)
  return (
    <div className="paper" style={accentVar(inv)}>
      <div className="paper-top">
        <div>
          {inv.logoDataUrl ? <div className="paper-logo"><img src={inv.logoDataUrl} alt="" /></div> : null}
          <div className="paper-biz">{inv.businessName || 'Your business'}</div>
          {inv.businessAddress ? <div className="paper-muted">{inv.businessAddress}</div> : null}
          {inv.businessEmail ? <div className="paper-muted">{inv.businessEmail}</div> : null}
        </div>
        <div className="paper-doctitle">
          <div className="t">Receipt</div>
          <div className="n">{payment.receiptNumber}</div>
        </div>
      </div>
      <div className="receipt-band">
        <div>
          <div className="rl">Payment received — thank you</div>
          <div className="ra">{formatMoney(payment.amount, inv.currency)}</div>
        </div>
        <div className="rf">{balance <= 0.005 ? 'Paid in full' : 'Part payment'}</div>
      </div>
      <div className="paper-details">
        <div className="drow"><span className="dk">Receipt</span><span className="dv">{payment.receiptNumber}</span></div>
        <div className="drow"><span className="dk">Invoice</span><span className="dv">{inv.number}</span></div>
        <div className="drow"><span className="dk">Received from</span><span className="dv">{inv.clientName || 'Client'}</span></div>
        <div className="drow"><span className="dk">Payment date</span><span className="dv">{formatDate(payment.paidAt)}</span></div>
        <div className="drow"><span className="dk">Method</span><span className="dv">{METHOD_LABELS[payment.method]}</span></div>
        {payment.reference ? <div className="drow"><span className="dk">Reference</span><span className="dv">{payment.reference}</span></div> : null}
        <div className="drow"><span className="dk">Invoice total</span><span className="dv">{formatMoney(t.total, inv.currency)}</span></div>
        <div className="drow"><span className="dk">Balance remaining</span><span className={`dv ${balance <= 0.005 ? 'mint' : ''}`}>{formatMoney(balance, inv.currency)}</span></div>
      </div>
      <table className="paper-table">
        <thead><tr><th>Invoice items</th><th className="r">Qty</th><th className="r">Unit price</th><th className="r">Amount</th></tr></thead>
        <tbody>
          {inv.items.map((it) => (
            <tr key={it.id}>
              <td>{it.description || 'Item'}</td>
              <td className="r">{it.quantity}</td>
              <td className="r">{formatMoney(it.unitPrice, inv.currency)}</td>
              <td className="r amt">{formatMoney(it.quantity * it.unitPrice, inv.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {inv.notes ? <div className="paper-notes">{inv.notes}</div> : null}
      <div className="paper-foot"><span>{inv.businessName || 'SnapBill'}</span><span>Receipt created with SnapBill</span></div>
    </div>
  )
}

/* ---------------- app ---------------- */
type View = 'new' | 'history' | 'settings'
type HistTab = 'invoices' | 'receipts'
interface ConfirmState { title: string; body: string; confirmLabel: string; onConfirm: () => void }

export default function App() {
  const [boot] = useState(loadInitial)
  const [settings, setSettings] = useState<Settings>(boot.settings)
  const [invoices, setInvoices] = useState<Invoice[]>(boot.invoices)
  const [currentId, setCurrentId] = useState(boot.currentId)
  const [view, setView] = useState<View>('new')
  const [histTab, setHistTab] = useState<HistTab>('invoices')
  const [search, setSearch] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [receiptView, setReceiptView] = useState<{ invoiceId: string; paymentId: string } | null>(null)
  const [toast, setToast] = useState('')
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const [busy, setBusy] = useState('')
  const [supportOpen, setSupportOpen] = useState(false)
  const [sharedState, setSharedState] = useState<{ payload: SharedPayload | null; invalid: boolean }>(() => {
    const payload = sharedFromHash()
    return { payload, invalid: !payload && window.location.hash.startsWith('#/s/') }
  })
  const shared = sharedState.payload
  const logoRef = useRef<HTMLInputElement>(null)

  // payment form
  const [payAmount, setPayAmount] = useState('')
  const [payDate, setPayDate] = useState(todayISO())
  const [payMethod, setPayMethod] = useState<PaymentMethod>('bank_transfer')
  const [payRef, setPayRef] = useState('')
  const [payNote, setPayNote] = useState('')
  const [payError, setPayError] = useState('')

  useEffect(() => { saveJSON(SETTINGS_KEY, settings) }, [settings])
  useEffect(() => { saveJSON(INVOICES_KEY, invoices) }, [invoices])
  useEffect(() => {
    const onHash = () => {
      const payload = sharedFromHash()
      setSharedState({ payload, invalid: !payload && window.location.hash.startsWith('#/s/') })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 3400)
    return () => window.clearTimeout(t)
  }, [toast])

  const current = invoices.find((i) => i.id === currentId) ?? invoices[0]
  const totals = current ? calcTotals(current) : null

  function say(msg: string) { setToast(msg) }

  function patchCurrent(patch: Partial<Invoice>) {
    if (!current) return
    setInvoices((prev) => prev.map((iv) => (iv.id === current.id ? { ...iv, ...patch, updatedAt: new Date().toISOString() } : iv)))
  }
  function patchSettings(patch: Partial<Settings>) {
    setSettings((s) => ({ ...s, ...patch }))
  }

  function newInvoice() {
    const n = settings.nextInvoiceNumber || 1
    const inv = createInvoiceFromSettings(settings, n)
    patchSettings({ nextInvoiceNumber: n + 1 })
    setInvoices((prev) => [inv, ...prev])
    setCurrentId(inv.id)
    setView('new')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    say(`New invoice ${inv.number} created`)
  }

  function openInvoice(id: string) {
    setCurrentId(id)
    setView('new')
    window.scrollTo({ top: 0 })
  }

  function duplicateInvoice(inv: Invoice) {
    const n = settings.nextInvoiceNumber || 1
    const copy = duplicateInvoiceOf(inv, settings, n)
    patchSettings({ nextInvoiceNumber: n + 1 })
    setInvoices((prev) => [copy, ...prev])
    setCurrentId(copy.id)
    setView('new')
    say(`Duplicated as ${copy.number}`)
  }

  function deleteInvoice(inv: Invoice) {
    setConfirm({
      title: `Delete invoice ${inv.number}?`,
      body: 'This removes the invoice and all of its receipts from this device. This cannot be undone — download a PDF first if you need a copy.',
      confirmLabel: 'Delete invoice',
      onConfirm: () => {
        setConfirm(null)
        if (invoices.length <= 1) {
          const n = settings.nextInvoiceNumber || 1
          const fresh = createInvoiceFromSettings(settings, n)
          patchSettings({ nextInvoiceNumber: n + 1 })
          setInvoices([fresh])
          setCurrentId(fresh.id)
        } else {
          const rest = invoices.filter((i) => i.id !== inv.id)
          setInvoices(rest)
          if (current?.id === inv.id) setCurrentId(rest[0].id)
        }
        setView('new')
        say(`Invoice ${inv.number} deleted`)
      },
    })
  }

  function updateItem(id: string, patch: Partial<Invoice['items'][number]>) {
    if (!current) return
    patchCurrent({ items: current.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) })
  }

  /* ---------- export / share ---------- */
  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 4000)
  }

  async function exportPdf(mode: 'download' | 'print' | 'share', kind: DocKind, inv: Invoice, payment?: Payment) {
    const key = `${mode}-${kind}`
    setBusy(key)
    try {
      const { generatePdfBlob } = await import('./pdf')
      const blob = await generatePdfBlob(kind, inv, payment)
      const filename = fileNameFor(kind, inv, payment?.receiptNumber)
      if (mode === 'download') {
        downloadBlob(blob, filename)
        say(`${kind === 'receipt' ? 'Receipt' : 'Invoice'} PDF downloaded`)
      } else if (mode === 'print') {
        const url = URL.createObjectURL(blob)
        const w = window.open(url, '_blank')
        if (!w) {
          downloadBlob(blob, filename)
          say('Pop-up blocked — downloaded the PDF instead so you can print it')
        } else {
          say('Opening PDF — use Print in the viewer to print or save')
        }
        window.setTimeout(() => URL.revokeObjectURL(url), 60000)
      } else {
        const file = new File([blob], filename, { type: 'application/pdf' })
        const nav = navigator as unknown as { canShare?: (d: unknown) => boolean; share?: (d: unknown) => Promise<void> }
        if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
          await nav.share({ files: [file], title: filename })
        } else if (nav.share) {
          await nav.share({ title: filename, text: `${kind === 'receipt' ? 'Receipt' : 'Invoice'} ${kind === 'receipt' ? payment?.receiptNumber : inv.number}`, url: shareUrlFor(kind, inv, payment?.id) })
        } else {
          downloadBlob(blob, filename)
          say('Sharing files is not supported here — PDF downloaded instead')
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') say('Something went wrong creating the PDF. Please try again.')
    } finally {
      setBusy('')
    }
  }

  async function copyLink(kind: DocKind, inv: Invoice, payment?: Payment) {
    const url = shareUrlFor(kind, inv, payment?.id)
    try {
      await navigator.clipboard.writeText(url)
      say('Share link copied — anyone with it can open this document')
    } catch {
      say(url)
    }
  }

  function emailDoc(kind: DocKind, inv: Invoice, payment?: Payment) {
    const url = shareUrlFor(kind, inv, payment?.id)
    const t = calcTotals(inv)
    const isR = kind === 'receipt' && payment
    const subject = isR
      ? `Receipt ${payment.receiptNumber} — payment received`
      : `Invoice ${inv.number} from ${inv.businessName || 'SnapBill'}`
    const body = isR
      ? `Hi ${inv.clientName || 'there'},\n\nThank you — we've received your payment of ${formatMoney(payment.amount, inv.currency)} for invoice ${inv.number}.\nReceipt: ${payment.receiptNumber}\nMethod: ${METHOD_LABELS[payment.method]}${payment.reference ? ` (${payment.reference})` : ''}\nBalance remaining: ${formatMoney(balanceAfterPayment(inv, payment.id), inv.currency)}\n\nView or print your receipt here:\n${url}`
      : `Hi ${inv.clientName || 'there'},\n\nHere's invoice ${inv.number} for ${formatMoney(t.paid > 0 ? t.balance : t.total, inv.currency)}${t.paid > 0 ? ` (${formatMoney(t.balance, inv.currency)} balance remaining)` : ''}, due ${formatDate(inv.dueDate)}.\n\nView or print it here:\n${url}\n\nThank you,\n${inv.businessName || ''}`
    window.location.href = `mailto:${inv.clientEmail || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  function actionButtons(kind: DocKind, inv: Invoice, payment?: Payment, mint = false) {
    const isR = kind === 'receipt'
    return (
      <div className="action-grid">
        <button className={`btn ${isR || mint ? 'btn-mint' : 'btn-primary'}`} disabled={busy !== ''} onClick={() => void exportPdf('print', kind, inv, payment)}>
          {I.printer} {busy === `print-${kind}` ? 'Preparing…' : 'Print / Save PDF'}
        </button>
        <button className="btn" disabled={busy !== ''} onClick={() => void exportPdf('download', kind, inv, payment)}>
          {I.download} {busy === `download-${kind}` ? 'Preparing…' : 'Download PDF'}
        </button>
        <button className="btn" onClick={() => void copyLink(kind, inv, payment)}>{I.share} Copy share link</button>
        <button className="btn" onClick={() => emailDoc(kind, inv, payment)}>{I.mail} Email{inv.clientEmail ? '' : '…'}</button>
        <button className="btn" style={{ gridColumn: '1 / -1' }} disabled={busy !== ''} onClick={() => void exportPdf('share', kind, inv, payment)}>
          {I.share} Share PDF file…
        </button>
      </div>
    )
  }

  /* ---------- payments / receipts ---------- */
  function openPayment(targetArg?: Invoice) {
    const target = targetArg ?? current
    if (!target) return
    const t = calcTotals(target)
    if (target.id !== current?.id) setCurrentId(target.id)
    setPayAmount(String(t.balance))
    setPayDate(todayISO())
    setPayMethod('bank_transfer')
    setPayRef('')
    setPayNote('')
    setPayError('')
    setPaymentOpen(true)
  }

  function confirmPayment() {
    if (!current || !totals) return
    const amount = round2(parseFloat(payAmount) || 0)
    if (!payDate) return setPayError('Choose the payment date.')
    if (!(amount > 0)) return setPayError('Enter an amount greater than zero.')
    if (amount > totals.balance + 0.005) return setPayError(`Amount exceeds the balance due (${formatMoney(totals.balance, current.currency)}).`)
    const rn = settings.nextReceiptNumber || 1
    const receiptNumber = formatReceiptNumber(rn)
    const payment: Payment = {
      id: uid(),
      receiptNumber,
      paidAt: payDate,
      method: payMethod,
      amount,
      balanceAfter: round2(totals.balance - amount),
      reference: payRef.trim() || undefined,
      internalNote: payNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    }
    patchSettings({ nextReceiptNumber: rn + 1 })
    setInvoices((prev) => prev.map((iv) => (iv.id === current.id ? { ...iv, payments: [...iv.payments, payment], updatedAt: new Date().toISOString() } : iv)))
    setPaymentOpen(false)
    setReceiptView({ invoiceId: current.id, paymentId: payment.id })
    say(`Payment recorded — receipt ${receiptNumber} is ready`)
  }

  function deletePayment(inv: Invoice, payment: Payment) {
    setConfirm({
      title: `Delete receipt ${payment.receiptNumber}?`,
      body: `This removes the ${formatMoney(payment.amount, inv.currency)} payment from invoice ${inv.number} and restores its balance. The receipt can no longer be viewed or printed.`,
      confirmLabel: 'Delete receipt',
      onConfirm: () => {
        setConfirm(null)
        setReceiptView(null)
        setInvoices((prev) =>
          prev.map((iv) => {
            if (iv.id !== inv.id) return iv
            const next = { ...iv, payments: iv.payments.filter((p) => p.id !== payment.id), updatedAt: new Date().toISOString() }
            return { ...next, payments: recomputeBalances(next) }
          }),
        )
        say(`Receipt ${payment.receiptNumber} deleted — balance restored`)
      },
    })
  }

  const receiptTarget = receiptView ? invoices.find((i) => i.id === receiptView.invoiceId) : undefined
  const receiptPayment = receiptTarget && receiptView ? receiptTarget.payments.find((p) => p.id === receiptView.paymentId) : undefined

  async function onLogoFile(file: File | undefined) {
    if (!file) return
    try {
      const dataUrl = await downscaleLogo(file)
      patchSettings({ logoDataUrl: dataUrl })
      say('Logo saved to your branding')
    } catch {
      say('Could not read that image. Try a PNG or JPG.')
    }
  }

  /* ---------- shared view ---------- */
  if (shared) {
    const inv = shared.invoice
    const payment = shared.kind === 'receipt' ? inv.payments.find((p) => p.id === shared.paymentId) ?? inv.payments[inv.payments.length - 1] : undefined
    const valid = shared.kind === 'invoice' || !!payment
    return (
      <div>
        <div className="orb orb-a" /><div className="orb orb-b" /><div className="orb orb-c" />
        <div className="shared-wrap">
          <div className="shared-batch">
            <div className="brand-mark"><img src={LOGO_SRC} alt="SnapBill logo" /></div>
            <div>
              <div className="brand-name">SnapBill</div>
              <div className="brand-sub">Someone shared this {shared.kind} with you</div>
            </div>
            <button className="btn btn-sm btn-primary" style={{ marginLeft: 'auto' }} onClick={() => { window.location.hash = ''; setSharedState({ payload: null, invalid: false }); window.scrollTo(0, 0) }}>
              {I.plus} Create my own
            </button>
          </div>
          {!valid ? (
            <div className="panel empty"><div className="big">This link looks incomplete</div><p>The receipt data could not be read from this link.</p></div>
          ) : (
            <>
              {shared.kind === 'receipt' && payment ? <ReceiptPaper inv={inv} payment={payment} /> : <InvoicePaper inv={inv} />}
              {actionButtons(shared.kind, inv, payment, true)}
              <div className="link-warn">{I.alert}<span>This document is carried inside the link itself — anyone who has the link can open it. Only share it with the intended recipient.</span></div>
            </>
          )}
          <p className="foot-note">No account was needed to view this. Sent with SnapBill — the urgent, login-free invoicer.</p>
        </div>
        {toast ? <div className="toast" role="status">{toast}</div> : null}
      </div>
    )
  }

  if (sharedState.invalid) {
    return (
      <div>
        <div className="orb orb-a" /><div className="orb orb-b" /><div className="orb orb-c" />
        <div className="shared-wrap">
          <div className="shared-batch">
            <div className="brand-mark"><img src={LOGO_SRC} alt="SnapBill logo" /></div>
            <div>
              <div className="brand-name">SnapBill</div>
              <div className="brand-sub">Shared document</div>
            </div>
          </div>
          <div className="panel empty">
            <div className="big">This link looks incomplete</div>
            <p style={{ lineHeight: 1.6 }}>The document inside this link couldn't be read — it may have been truncated when the link was copied or sent (chat and email apps sometimes cut long links). Ask the sender to copy the full link again.</p>
            <button className="btn btn-primary" onClick={() => { window.location.hash = ''; setSharedState({ payload: null, invalid: false }); window.scrollTo(0, 0) }}>{I.plus} Create my own invoice</button>
          </div>
        </div>
      </div>
    )
  }

  if (!current || !totals) return null
  const due = dueInfo(current)
  const urgClass = due.tone === 'paid' ? 'urg-paid' : due.tone === 'overdue' ? 'urg-overdue' : due.tone === 'today' ? 'urg-today' : due.tone === 'soon' ? 'urg-soon' : ''

  const navItems: { id: View; label: string; icon: ReactNode }[] = [
    { id: 'new', label: 'Invoice', icon: I.file },
    { id: 'history', label: 'History', icon: I.clock },
    { id: 'settings', label: 'Settings', icon: I.sliders },
  ]

  const allReceipts = invoices.flatMap((inv) => inv.payments.map((p) => ({ inv, p }))).sort((a, b) => b.p.createdAt.localeCompare(a.p.createdAt))
  const q = search.trim().toLowerCase()
  const filteredInvoices = invoices.filter((inv) => !q || inv.number.toLowerCase().includes(q) || inv.clientName.toLowerCase().includes(q) || inv.clientEmail.toLowerCase().includes(q))
  const filteredReceipts = allReceipts.filter(({ inv, p }) => !q || p.receiptNumber.toLowerCase().includes(q) || inv.number.toLowerCase().includes(q) || inv.clientName.toLowerCase().includes(q))

  return (
    <div>
      <div className="orb orb-a" /><div className="orb orb-b" /><div className="orb orb-c" />
      <div className="app">
        <header className="topbar">
          <button className="brand" onClick={() => setView('new')} aria-label="SnapBill home">
            <span className="brand-mark"><img src={LOGO_SRC} alt="SnapBill logo" /></span>
            <span>
              <span className="brand-name">SnapBill</span>
              <span className="brand-sub" style={{ display: 'block' }}>Invoices in a snap. Paid by link.</span>
            </span>
          </button>
          <nav className="topnav" aria-label="Main">
            {navItems.map((n) => (
              <button key={n.id} className={`navbtn ${view === n.id ? 'active' : ''}`} onClick={() => setView(n.id)}>{n.icon}{n.label}</button>
            ))}
          </nav>
        </header>

        {view === 'new' && (
          <main className="layout">
            {/* ---------- editor ---------- */}
            <section className="panel" aria-label="Invoice editor">
              <div className={`urgency ${urgClass}`}>
                <span className="rail" />
                <div>
                  {due.label}
                  <small>{totals.status === 'paid' ? `Invoice ${current.number} is fully settled.` : totals.balance > 0 ? `${formatMoney(totals.balance, current.currency)} still to pay on ${current.number}.` : ''}</small>
                </div>
                <span className={`status-pill st-${totals.status}`} style={{ marginLeft: 'auto' }}><span className="dot" />{statusLabel(totals.status)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div className="eyebrow">Invoice editor</div>
                  <h1 className="h-title">{current.number}</h1>
                  <p className="h-sub">Autosaves on this device as you type.</p>
                </div>
                <div className="btn-row">
                  <button className="btn btn-sm" onClick={() => duplicateInvoice(current)}>{I.copy} Duplicate</button>
                  <button className="btn btn-sm btn-primary" onClick={newInvoice}>{I.plus} New invoice</button>
                </div>
              </div>

              {/* business */}
              <div className="section">
                <h2 className="section-title"><span className="sec-ico">{I.briefcase}</span>From</h2>
                <div className="biz-snapshot">
                  <div className="row">
                    <div>
                      <strong>{current.businessName || 'Your business'}</strong>
                      {current.businessAddress ? <div>{current.businessAddress}</div> : null}
                      {current.businessEmail ? <div>{current.businessEmail}</div> : null}
                      {!current.businessName ? <div className="hint">Add your business name, logo and defaults once in Settings — they stamp onto every new invoice.</div> : null}
                    </div>
                    <button className="btn btn-sm btn-ghost" onClick={() => setView('settings')}>Settings</button>
                  </div>
                </div>
              </div>

              {/* client */}
              <div className="section">
                <h2 className="section-title"><span className="sec-ico">{I.users}</span>Bill to</h2>
                <label className="field"><span>Client name</span>
                  <input value={current.clientName} placeholder="e.g. Acme Studio Ltd" onChange={(e) => patchCurrent({ clientName: e.target.value })} />
                </label>
                <div className="grid2">
                  <label className="field"><span>Client email (for sharing)</span>
                    <input type="email" value={current.clientEmail} placeholder=" accounts@acme.com" onChange={(e) => patchCurrent({ clientEmail: e.target.value })} />
                  </label>
                  <label className="field"><span>Client address</span>
                    <input value={current.clientAddress} placeholder="Street, City, Postcode" onChange={(e) => patchCurrent({ clientAddress: e.target.value })} />
                  </label>
                </div>
              </div>

              {/* dates */}
              <div className="section">
                <h2 className="section-title"><span className="sec-ico">{I.clock}</span>Dates &amp; money</h2>
                <div className="grid2">
                  <label className="field"><span>Issued</span>
                    <input type="date" value={current.issueDate} onChange={(e) => patchCurrent({ issueDate: e.target.value })} />
                  </label>
                  <label className="field"><span>Due date</span>
                    <input type="date" value={current.dueDate} onChange={(e) => patchCurrent({ dueDate: e.target.value })} />
                  </label>
                  <label className="field"><span>Currency</span>
                    <select value={current.currency} onChange={(e) => patchCurrent({ currency: e.target.value })}>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className="field"><span>Tax rate (%)</span>
                    <input type="number" min={0} step="0.1" value={current.taxRate || ''} placeholder="0" onChange={(e) => patchCurrent({ taxRate: parseFloat(e.target.value) || 0 })} />
                  </label>
                </div>
              </div>

              {/* items */}
              <div className="section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <h2 className="section-title" style={{ marginBottom: 0 }}><span className="sec-ico">{I.list}</span>Items</h2>
                  <button className="btn btn-sm" onClick={() => patchCurrent({ items: [...current.items, emptyItem()] })}>{I.plus} Add item</button>
                </div>
                {current.items.map((it, idx) => (
                  <div className="item-card" key={it.id}>
                    <div className="item-head">
                      <b>Item {idx + 1}</b>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="mono" style={{ fontSize: 13 }}>{formatMoney(it.quantity * it.unitPrice, current.currency)}</span>
                        <button className="icon-btn danger" aria-label={`Remove item ${idx + 1}`} disabled={current.items.length <= 1}
                          onClick={() => patchCurrent({ items: current.items.filter((x) => x.id !== it.id) })}>{I.trash}</button>
                      </span>
                    </div>
                    <label className="field"><span>Description</span>
                      <input value={it.description} placeholder="e.g. Website design — landing page" onChange={(e) => updateItem(it.id, { description: e.target.value })} />
                    </label>
                    <div className="grid2">
                      <label className="field" style={{ marginBottom: 0 }}><span>Quantity</span>
                        <input type="number" min={0} step="1" value={it.quantity || ''} placeholder="1" onChange={(e) => updateItem(it.id, { quantity: parseFloat(e.target.value) || 0 })} />
                      </label>
                      <label className="field" style={{ marginBottom: 0 }}><span>Unit price</span>
                        <input type="number" min={0} step="0.01" value={it.unitPrice || ''} placeholder="0.00" onChange={(e) => updateItem(it.id, { unitPrice: parseFloat(e.target.value) || 0 })} />
                      </label>
                    </div>
                  </div>
                ))}
                <div className="totals-box">
                  <div className="trow"><span>Subtotal</span><b>{formatMoney(totals.subtotal, current.currency)}</b></div>
                  {totals.tax > 0 ? <div className="trow"><span>Tax ({current.taxRate}%)</span><b>{formatMoney(totals.tax, current.currency)}</b></div> : null}
                  {totals.paid > 0 ? <div className="trow"><span>Paid so far</span><b className="neg">-{formatMoney(totals.paid, current.currency)}</b></div> : null}
                  <div className="trow grand"><span>{totals.paid > 0 ? 'Balance due' : 'Total due'}</span><b>{formatMoney(totals.paid > 0 ? totals.balance : totals.total, current.currency)}</b></div>
                </div>
              </div>

              {/* notes */}
              <div className="section">
                <label className="field"><span>Notes / payment instructions</span>
                  <textarea value={current.notes} placeholder="Bank details, thank-you note…" onChange={(e) => patchCurrent({ notes: e.target.value })} />
                </label>
              </div>

              {/* payments */}
              {current.payments.length > 0 && (
                <div className="section">
                  <h2 className="section-title"><span className="sec-ico">{I.receipt}</span>Payments &amp; receipts</h2>
                  {[...current.payments].reverse().map((p) => (
                    <div className="pay-row" key={p.id}>
                      <div>
                        <div className="pr-num">{p.receiptNumber} · <span style={{ color: '#b9f3da' }}>{formatMoney(p.amount, current.currency)}</span></div>
                        <div className="pr-meta">{METHOD_LABELS[p.method]} · {formatDate(p.paidAt)}{p.reference ? ` · Ref ${p.reference}` : ''} · Balance after: {formatMoney(balanceAfterPayment(current, p.id), current.currency)}</div>
                      </div>
                      <div className="pay-actions">
                        <button className="btn btn-sm" onClick={() => setReceiptView({ invoiceId: current.id, paymentId: p.id })}>{I.eye} Receipt</button>
                        <button className="icon-btn" aria-label={`Download ${p.receiptNumber} PDF`} onClick={() => void exportPdf('download', 'receipt', current, p)}>{I.download}</button>
                        <button className="icon-btn" aria-label={`Copy link for ${p.receiptNumber}`} onClick={() => void copyLink('receipt', current, p)}>{I.share}</button>
                        <button className="icon-btn danger" aria-label={`Delete ${p.receiptNumber}`} onClick={() => deletePayment(current, p)}>{I.trash}</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {totals.balance > 0.005 ? (
                <button className="btn btn-mint btn-block" style={{ marginTop: 18 }} onClick={() => openPayment()}>{I.check} Record payment{totals.paid > 0 ? ' (another)' : ''} — issue receipt</button>
              ) : totals.paid > 0 ? (
                <p className="hint" style={{ marginTop: 16 }}>{I.check} Paid in full — receipts are listed above and in History.</p>
              ) : null}

              <div style={{ marginTop: 20, borderTop: '1px solid var(--stroke)', paddingTop: 16 }}>
                <button className="btn btn-danger btn-sm" onClick={() => deleteInvoice(current)}>{I.trash} Delete this invoice</button>
              </div>
            </section>

            {/* ---------- preview (desktop) ---------- */}
            <aside className="preview-col" aria-label="Invoice preview">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, padding: '0 4px' }}>
                <div>
                  <div className="eyebrow">Live preview</div>
                  <div style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 18 }}>Exactly what they receive</div>
                </div>
                <span className={`status-pill st-${totals.status}`}><span className="dot" />{statusLabel(totals.status)}</span>
              </div>
              <InvoicePaper inv={current} />
              {totals.balance > 0.005 && (
                <button className="btn btn-mint btn-block" style={{ marginTop: 14 }} onClick={() => openPayment()}>{I.check} Record payment — issue receipt</button>
              )}
              {actionButtons('invoice', current)}
              <div className="link-warn">{I.alert}<span>Share links carry the document inside the URL — anyone with the link can open it. Logos stay in PDFs but not in links.</span></div>
            </aside>
          </main>
        )}

        {view === 'history' && (
          <main>
            <div className="eyebrow">On this device only</div>
            <h1 className="h-title">History</h1>
            <p className="h-sub" style={{ marginBottom: 16 }}>Every saved invoice and receipt. Nothing is uploaded anywhere.</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
              <div className="tabs" role="tablist" aria-label="History type">
                <button className={`tabbtn ${histTab === 'invoices' ? 'active' : ''}`} onClick={() => setHistTab('invoices')}>Invoices ({invoices.length})</button>
                <button className={`tabbtn ${histTab === 'receipts' ? 'active' : ''}`} onClick={() => setHistTab('receipts')}>Receipts ({allReceipts.length})</button>
              </div>
              <div className="searchbar">{I.search}
                <input className="plain-input" placeholder="Search number or client…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search history" />
              </div>
              <button className="btn btn-primary" onClick={newInvoice}>{I.plus} New invoice</button>
            </div>

            {histTab === 'invoices' && (
              filteredInvoices.length === 0 ? (
                <div className="panel empty"><div className="big">No invoices found</div><p>Try a different search — or create a fresh invoice.</p>
                  <button className="btn btn-primary" onClick={newInvoice}>{I.plus} New invoice</button></div>
              ) : filteredInvoices.map((inv) => {
                const t = calcTotals(inv)
                const d = dueInfo(inv)
                return (
                  <div className="hist-card" key={inv.id}>
                    <div className="hist-top">
                      <div>
                        <span className="hist-num">{inv.number}</span>{' '}
                        <span className={`status-pill st-${t.status}`} style={{ verticalAlign: 'middle' }}><span className="dot" />{statusLabel(t.status)}</span>
                        <div className="hist-client">{inv.clientName || 'No client yet'}</div>
                        <div className="hist-meta">{d.label} · Issued {formatDate(inv.issueDate)} · {inv.payments.length} receipt{inv.payments.length === 1 ? '' : 's'}</div>
                      </div>
                      <div className="hist-amt">
                        <div className="a">{formatMoney(t.paid > 0 ? t.balance : t.total, inv.currency)}</div>
                        <div className="b">{inv.currency}{t.paid > 0 ? ' balance' : ' total'}</div>
                      </div>
                    </div>
                    <div className="hist-actions">
                      <button className="btn btn-sm btn-primary" onClick={() => openInvoice(inv.id)}>{I.eye} Open</button>
                      {t.balance > 0.005 ? <button className="btn btn-sm btn-mint" onClick={() => openPayment(inv)}>{I.check} Record payment</button> : null}
                      <button className="btn btn-sm" onClick={() => duplicateInvoice(inv)}>{I.copy} Duplicate</button>
                      <button className="btn btn-sm" onClick={() => void exportPdf('download', 'invoice', inv)}>{I.download} PDF</button>
                      <button className="btn btn-sm" onClick={() => void copyLink('invoice', inv)}>{I.share} Link</button>
                      <button className="icon-btn danger" aria-label={`Delete ${inv.number}`} onClick={() => deleteInvoice(inv)}>{I.trash}</button>
                    </div>
                  </div>
                )
              })
            )}

            {histTab === 'receipts' && (
              filteredReceipts.length === 0 ? (
                <div className="panel empty"><div className="big">No receipts yet</div><p>When you record a payment on an invoice, its receipt appears here — ready to print or share.</p></div>
              ) : filteredReceipts.map(({ inv, p }) => (
                <div className="hist-card" key={p.id}>
                  <div className="hist-top">
                    <div>
                      <span className="hist-num">{p.receiptNumber}</span>{' '}
                      <span className="status-pill st-paid"><span className="dot" />Paid</span>
                      <div className="hist-client">{inv.clientName || 'Client'} · Invoice {inv.number}</div>
                      <div className="hist-meta">{METHOD_LABELS[p.method]} · {formatDate(p.paidAt)}{p.reference ? ` · Ref ${p.reference}` : ''} · Balance after: {formatMoney(balanceAfterPayment(inv, p.id), inv.currency)}</div>
                    </div>
                    <div className="hist-amt"><div className="a">{formatMoney(p.amount, inv.currency)}</div><div className="b">received</div></div>
                  </div>
                  <div className="hist-actions">
                    <button className="btn btn-sm btn-mint" onClick={() => setReceiptView({ invoiceId: inv.id, paymentId: p.id })}>{I.receipt} View receipt</button>
                    <button className="btn btn-sm" onClick={() => void exportPdf('print', 'receipt', inv, p)}>{I.printer} Print</button>
                    <button className="btn btn-sm" onClick={() => void exportPdf('download', 'receipt', inv, p)}>{I.download} PDF</button>
                    <button className="btn btn-sm" onClick={() => void copyLink('receipt', inv, p)}>{I.share} Link</button>
                    <button className="btn btn-sm" onClick={() => emailDoc('receipt', inv, p)}>{I.mail} Email</button>
                    <button className="icon-btn danger" aria-label={`Delete ${p.receiptNumber}`} onClick={() => deletePayment(inv, p)}>{I.trash}</button>
                  </div>
                </div>
              ))
            )}
          </main>
        )}

        {view === 'settings' && (
          <main className="panel" style={{ maxWidth: 760, margin: '0 auto' }}>
            <div className="eyebrow">Your stamp on every document</div>
            <h1 className="h-title">Brand settings</h1>
            <p className="h-sub" style={{ marginBottom: 6 }}>Set once — new invoices inherit these. Saved only on this device; no account anywhere.</p>

            <div className="section">
              <h2 className="section-title"><span className="sec-ico">{I.image}</span>Logo</h2>
              <div className="logo-preview">
                {settings.logoDataUrl ? <img src={settings.logoDataUrl} alt="Your logo" /> : <div className="logo-placeholder">No logo</div>}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Business logo</div>
                  <div className="hint">Appears on invoice &amp; receipt PDFs and previews (not inside share links).</div>
                </div>
                <div className="btn-row">
                  <button className="btn btn-sm" onClick={() => logoRef.current?.click()}>{I.image} Upload</button>
                  {settings.logoDataUrl ? <button className="btn btn-sm btn-danger" onClick={() => patchSettings({ logoDataUrl: undefined })}>{I.trash} Remove</button> : null}
                </div>
                <input ref={logoRef} type="file" accept="image/*" hidden onChange={(e) => { void onLogoFile(e.target.files?.[0]); e.target.value = '' }} />
              </div>
            </div>

            <div className="section">
              <h2 className="section-title"><span className="sec-ico">{I.briefcase}</span>Business</h2>
              <label className="field"><span>Business name</span>
                <input value={settings.businessName} placeholder="e.g. Danen Design" onChange={(e) => patchSettings({ businessName: e.target.value })} />
              </label>
              <div className="grid2">
                <label className="field"><span>Business email</span>
                  <input type="email" value={settings.businessEmail} placeholder="hello@yourbusiness.com" onChange={(e) => patchSettings({ businessEmail: e.target.value })} />
                </label>
                <label className="field"><span>Business address</span>
                  <input value={settings.businessAddress} placeholder="Street, City, Postcode" onChange={(e) => patchSettings({ businessAddress: e.target.value })} />
                </label>
              </div>
            </div>

            <div className="section">
              <h2 className="section-title"><span className="sec-ico">{I.cash}</span>Defaults</h2>
              <div className="grid3">
                <label className="field"><span>Currency</span>
                  <select value={settings.currency} onChange={(e) => patchSettings({ currency: e.target.value })}>
                    {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="field"><span>Default tax (%)</span>
                  <input type="number" min={0} step="0.1" value={settings.defaultTaxRate || ''} placeholder="0" onChange={(e) => patchSettings({ defaultTaxRate: parseFloat(e.target.value) || 0 })} />
                </label>
                <label className="field"><span>Payment term (days)</span>
                  <input type="number" min={0} step="1" value={settings.paymentTermDays || ''} placeholder="14" onChange={(e) => patchSettings({ paymentTermDays: parseInt(e.target.value) || 0 })} />
                </label>
              </div>
              <label className="field"><span>Default notes</span>
                <textarea value={settings.defaultNotes} onChange={(e) => patchSettings({ defaultNotes: e.target.value })} />
              </label>
              <div className="grid2">
                <div className="biz-snapshot"><span className="hint">Next invoice number</span><div className="mono" style={{ fontSize: 17, color: '#fff' }}>{formatInvoiceNumber(settings.nextInvoiceNumber || 1)}</div></div>
                <div className="biz-snapshot"><span className="hint">Next receipt number</span><div className="mono" style={{ fontSize: 17, color: '#fff' }}>{formatReceiptNumber(settings.nextReceiptNumber || 1)}</div></div>
              </div>
            </div>

            <div className="section">
              <h2 className="section-title"><span className="sec-ico">{I.sliders}</span>Accent colour</h2>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <input type="color" value={settings.accent} onChange={(e) => patchSettings({ accent: e.target.value })} aria-label="Accent colour picker" style={{ width: 64, borderRadius: 14, border: '1px solid var(--stroke)', background: 'rgba(10,18,34,0.45)' }} />
                <div className="swatches">
                  {ACCENT_PRESETS.map((c) => (
                    <button key={c} className={`swatch ${settings.accent?.toLowerCase() === c.toLowerCase() ? 'sel' : ''}`} style={{ background: c }} aria-label={`Accent ${c}`} onClick={() => patchSettings({ accent: c })} />
                  ))}
                </div>
              </div>
              <p className="hint">The accent bar appears at the top of every invoice and receipt you create from now on.</p>
            </div>

            <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap', marginTop: 22 }}>
              <button className="btn btn-primary" onClick={() => { patchCurrent({ businessName: settings.businessName, businessEmail: settings.businessEmail, businessAddress: settings.businessAddress, logoDataUrl: settings.logoDataUrl, accent: settings.accent }); say('Branding applied to the current invoice') }}>{I.check} Apply branding to current invoice</button>
              <button className="btn" onClick={() => setView('new')}>{I.file} Back to invoice</button>
            </div>

            <div className="section" style={{ borderTop: '1px solid var(--stroke)', paddingTop: 18 }}>
              <h2 className="section-title"><span className="sec-ico">{I.coffee}</span>Support SnapBill</h2>
              <p className="hint">SnapBill is free forever — no login, no fees, and your data never leaves this device. If it saved you time, a coffee keeps it going.</p>
              <div className="btn-row" style={{ marginTop: 10 }}>
                <button className="btn btn-primary" onClick={() => setSupportOpen(true)}>{I.coffee} Buy us a coffee</button>
              </div>
            </div>

            <div className="section" style={{ borderTop: '1px solid var(--stroke)', paddingTop: 18 }}>
              <h2 className="section-title"><span className="sec-ico">{I.alert}</span>On this device</h2>
              <p className="hint">Invoices, receipts, branding and settings live only in this browser's storage — clearing browser data erases them. Download PDFs of anything important.</p>
              <button className="btn btn-danger" onClick={() => setConfirm({
                title: 'Erase everything on this device?',
                body: 'All invoices, receipts and settings stored in this browser will be permanently deleted. Export PDFs first if you need copies.',
                confirmLabel: 'Erase all local data',
                onConfirm: () => { localStorage.removeItem(SETTINGS_KEY); localStorage.removeItem(INVOICES_KEY); window.location.reload() },
              })}>{I.trash} Erase all local data</button>
            </div>
          </main>
        )}

        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button className="btn btn-sm" onClick={() => setSupportOpen(true)}>{I.coffee} Buy us a coffee</button>
        </div>
        <p className="foot-note">SnapBill stores everything locally — no login, no server, no tracking. PDFs are generated in your browser.<br />Share links carry the document in the URL: only send them to the intended recipient.</p>
      </div>

      {/* mobile bars */}
      {view === 'new' && (
        <div className="mobilebar">
          <div>
            <div className="mb-label">{totals.paid > 0 ? 'Balance due' : 'Total due'}</div>
            <div className="mb-total">{formatMoney(totals.paid > 0 ? totals.balance : totals.total, current.currency)}</div>
          </div>
          {totals.balance > 0.005 ? (
            <button className="btn btn-mint btn-sm" onClick={() => openPayment()}>{I.check} Record payment</button>
          ) : null}
          <button className="btn btn-primary btn-sm" onClick={() => setShowPreview(true)}>{I.eye} Preview</button>
        </div>
      )}
      <nav className="bottomnav" aria-label="Main mobile">
        {navItems.map((n) => (
          <button key={n.id} className={`navbtn ${view === n.id ? 'active' : ''}`} onClick={() => setView(n.id)}>{n.icon}{n.label}</button>
        ))}
      </nav>

      {/* mobile preview */}
      {showPreview && view === 'new' && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Invoice preview" onClick={() => setShowPreview(false)}>
          <div className="sheet wide" onClick={(e) => e.stopPropagation()}>
            <div className="grabber" />
            <div className="sheet-head">
              <div><div className="eyebrow">Live preview</div><div className="sheet-title">{current.number}</div></div>
              <button className="icon-btn" aria-label="Close preview" onClick={() => setShowPreview(false)}>{I.x}</button>
            </div>
            <InvoicePaper inv={current} />
            {totals.balance > 0.005 && (
              <button className="btn btn-mint btn-block" style={{ marginTop: 14 }} onClick={() => { setShowPreview(false); openPayment() }}>{I.check} Record payment — issue receipt</button>
            )}
            {actionButtons('invoice', current)}
            <div className="link-warn">{I.alert}<span>Anyone with the share link can open this invoice. Logos appear in PDFs, not in links.</span></div>
          </div>
        </div>
      )}

      {/* record payment sheet */}
      {paymentOpen && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Record payment" onClick={() => setPaymentOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="grabber" />
            <div className="sheet-head">
              <div>
                <div className="eyebrow">Invoice {current.number}</div>
                <div className="sheet-title">Record payment</div>
                <p className="hint" style={{ margin: '4px 0 0' }}>Confirming creates a receipt you can print or share instantly.</p>
              </div>
              <button className="icon-btn" aria-label="Close" onClick={() => setPaymentOpen(false)}>{I.x}</button>
            </div>
            {payError ? <div className="error-note">{payError}</div> : null}
            <label className="field"><span>Amount paid ({current.currency})</span>
              <input type="number" min={0} step="0.01" inputMode="decimal" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} autoFocus />
            </label>
            <div className="grid2">
              <label className="field"><span>Payment date</span>
                <input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
              </label>
              <label className="field"><span>Method</span>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
                  {(Object.keys(METHOD_LABELS) as PaymentMethod[]).map((m) => <option key={m} value={m}>{METHOD_LABELS[m]}</option>)}
                </select>
              </label>
            </div>
            <label className="field"><span>Reference (optional)</span>
              <input value={payRef} placeholder="Transaction / cheque / transfer ID" onChange={(e) => setPayRef(e.target.value)} />
            </label>
            <label className="field"><span>Internal note (never shown on the receipt)</span>
              <input value={payNote} placeholder="e.g. reconciled against June statement" onChange={(e) => setPayNote(e.target.value)} />
            </label>
            <div className="balance-callout">
              <span>Balance after this payment</span>
              <b>{formatMoney(Math.max(round2(totals.balance - (parseFloat(payAmount) || 0)), 0), current.currency)}</b>
            </div>
            <button className="btn btn-mint btn-block" onClick={confirmPayment}>{I.check} Confirm payment &amp; create receipt</button>
            <button className="btn btn-ghost btn-block" style={{ marginTop: 6 }} onClick={() => setPaymentOpen(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* receipt viewer */}
      {receiptTarget && receiptPayment && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Receipt" onClick={() => setReceiptView(null)}>
          <div className="sheet wide" onClick={(e) => e.stopPropagation()}>
            <div className="grabber" />
            <div className="sheet-head">
              <div>
                <div className="eyebrow">Payment received</div>
                <div className="sheet-title">{receiptPayment.receiptNumber}</div>
              </div>
              <button className="icon-btn" aria-label="Close receipt" onClick={() => setReceiptView(null)}>{I.x}</button>
            </div>
            <ReceiptPaper inv={receiptTarget} payment={receiptPayment} />
            {actionButtons('receipt', receiptTarget, receiptPayment, true)}
            <div style={{ display: 'flex', gap: 9, marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn btn-danger btn-sm" onClick={() => deletePayment(receiptTarget, receiptPayment)}>{I.trash} Delete this receipt</button>
              {calcTotals(receiptTarget).balance > 0.005
                ? <button className="btn btn-mint btn-sm" onClick={() => { setReceiptView(null); setView('new'); openPayment(receiptTarget) }}>{I.plus} Record another payment</button>
                : null}
            </div>
            <div className="link-warn">{I.alert}<span>Anyone with the share link can open this receipt. Only send it to the payer or intended recipient.</span></div>
          </div>
        </div>
      )}

      {/* buy us a coffee sheet */}
      {supportOpen && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Buy us a coffee" onClick={() => setSupportOpen(false)}>
          <div className="sheet" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="grabber" />
            <div className="sheet-head">
              <div>
                <div className="eyebrow">Free forever</div>
                <div className="sheet-title">Buy us a coffee</div>
              </div>
              <button className="icon-btn" aria-label="Close" onClick={() => setSupportOpen(false)}>{I.x}</button>
            </div>
            <p className="h-sub" style={{ marginBottom: 18, lineHeight: 1.6 }}>SnapBill is free — no login, no fees, and your invoices never leave your device. If it saved you time, a coffee keeps it going. Thank you!</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a className="btn btn-primary btn-block" href={PAYSTACK_SUPPORT_URL} target="_blank" rel="noopener noreferrer">{I.cash} Pay with Paystack (NGN)</a>
              <a className="btn btn-block" style={{ background: 'linear-gradient(140deg, #f7931a, #e07b00)', borderColor: 'rgba(255,255,255,0.35)', color: '#fff', boxShadow: '0 12px 26px rgba(247,147,26,0.35)' }} href={NOWPAYMENTS_SUPPORT_URL} target="_blank" rel="noopener noreferrer">{I.coffee} Pay with Crypto · NOWPayments</a>
            </div>
            <p className="hint" style={{ textAlign: 'center', marginTop: 14 }}>Payments open securely on Paystack / NOWPayments in a new tab. No account needed here.</p>
            <button className="btn btn-ghost btn-block" style={{ marginTop: 4 }} onClick={() => setSupportOpen(false)}>Maybe later</button>
          </div>
        </div>
      )}

      {/* confirm dialog */}
      {confirm && (
        <div className="overlay" role="alertdialog" aria-modal="true" aria-label={confirm.title} onClick={() => setConfirm(null)} style={{ zIndex: 110 }}>
          <div className="sheet confirm-panel" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-title" style={{ marginBottom: 8 }}>{confirm.title}</div>
            <p className="h-sub" style={{ marginBottom: 18 }}>{confirm.body}</p>
            <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
              <button className="btn btn-danger" style={{ flex: 1 }} onClick={confirm.onConfirm}>{I.trash} {confirm.confirmLabel}</button>
              <button className="btn" style={{ flex: 1 }} onClick={() => setConfirm(null)}>Keep it</button>
            </div>
          </div>
        </div>
      )}

      {toast ? <div className="toast" role="status">{toast}</div> : null}
    </div>
  )
}
