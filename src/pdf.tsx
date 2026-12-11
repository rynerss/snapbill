import { Document, Image, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer'
import type { Invoice, Payment } from './types'
import { METHOD_LABELS, balanceAfterPayment, calcTotals, formatDate, formatMoney } from './lib'

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica', fontSize: 10, color: '#17233b', lineHeight: 1.45 },
  topBar: { height: 6, marginBottom: 22, borderRadius: 3 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  logo: { width: 120, maxHeight: 44, objectFit: 'contain', marginBottom: 8 },
  businessName: { fontFamily: 'Helvetica-Bold', fontSize: 13, marginBottom: 3 },
  muted: { color: '#66738c' },
  docTitle: { fontFamily: 'Helvetica-Bold', fontSize: 24, textAlign: 'right' },
  docNumber: { fontFamily: 'Courier-Bold', fontSize: 11, textAlign: 'right', color: '#66738c', marginTop: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 26 },
  label: { fontFamily: 'Helvetica-Bold', fontSize: 8, color: '#8a94a8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 5 },
  metaBox: { width: 180 },
  metaLine: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  metaValue: { fontFamily: 'Helvetica-Bold' },
  tableHead: { flexDirection: 'row', backgroundColor: '#eef2fa', paddingVertical: 7, paddingHorizontal: 8, marginTop: 26, borderRadius: 4 },
  th: { fontFamily: 'Helvetica-Bold', fontSize: 8, color: '#66738c', textTransform: 'uppercase', letterSpacing: 0.6 },
  row: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 8, borderBottom: '0.5px solid #e4e9f2' },
  colDesc: { width: '52%' },
  colQty: { width: '12%', textAlign: 'right' },
  colPrice: { width: '18%', textAlign: 'right' },
  colAmt: { width: '18%', textAlign: 'right', fontFamily: 'Helvetica-Bold' },
  totals: { alignSelf: 'flex-end', width: 210, marginTop: 16 },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  grand: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, marginTop: 4, borderTop: '1.2px solid #17233b' },
  grandLabel: { fontFamily: 'Helvetica-Bold', fontSize: 12 },
  grandValue: { fontFamily: 'Courier-Bold', fontSize: 13 },
  notes: { marginTop: 28, color: '#47536b' },
  footer: { position: 'absolute', bottom: 28, left: 40, right: 40, flexDirection: 'row', justifyContent: 'space-between', color: '#8a94a8', fontSize: 8 },
  stampRow: { marginTop: 12 },
  stamp: { alignSelf: 'flex-start', transform: 'rotate(-10deg)', borderWidth: 2, borderRadius: 6, paddingVertical: 5, paddingHorizontal: 12 },
  stampText: { fontFamily: 'Helvetica-Bold', fontSize: 13, letterSpacing: 1.5 },
  receiptBand: { borderRadius: 8, padding: 18, marginTop: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  receiptBandLabel: { color: '#d9f5e8', fontSize: 9, textTransform: 'uppercase', letterSpacing: 1.2, fontFamily: 'Helvetica-Bold' },
  receiptBandAmount: { color: '#ffffff', fontFamily: 'Courier-Bold', fontSize: 22, marginTop: 4 },
  receiptBandRight: { color: '#ffffff', fontFamily: 'Helvetica-Bold', fontSize: 12, textAlign: 'right' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottom: '0.5px solid #e4e9f2' },
  detailLabel: { color: '#66738c' },
  detailValue: { fontFamily: 'Helvetica-Bold' },
})

function BusinessBlock({ invoice }: { invoice: Invoice }) {
  return (
    <View>
      {invoice.logoDataUrl ? <Image src={invoice.logoDataUrl} style={styles.logo} /> : null}
      <Text style={styles.businessName}>{invoice.businessName || 'Your business'}</Text>
      {invoice.businessAddress ? <Text style={styles.muted}>{invoice.businessAddress}</Text> : null}
      {invoice.businessEmail ? <Text style={styles.muted}>{invoice.businessEmail}</Text> : null}
    </View>
  )
}

function Footer({ invoice }: { invoice: Invoice }) {
  return (
    <View style={styles.footer} fixed>
      <Text>{invoice.businessName || 'SnapBill'}</Text>
      <Text>Created with SnapBill — no account, no tracking</Text>
    </View>
  )
}

export function InvoicePdf({ invoice }: { invoice: Invoice }) {
  const t = calcTotals(invoice)
  const accent = invoice.accent || '#315CFF'
  const stamp =
    t.status === 'paid'
      ? { text: 'PAID', color: '#0E9F7A' }
      : t.status === 'partially_paid'
        ? { text: 'PARTLY PAID', color: '#315CFF' }
        : null
  return (
    <Document title={invoice.number} author={invoice.businessName || undefined}>
      <Page size="A4" style={styles.page}>
        <View style={[styles.topBar, { backgroundColor: accent }]} />
        <View style={styles.headerRow}>
          <BusinessBlock invoice={invoice} />
          <View>
            <Text style={styles.docTitle}>Invoice</Text>
            <Text style={styles.docNumber}>{invoice.number}</Text>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <View>
            <Text style={styles.label}>Billed to</Text>
            <Text style={styles.businessName}>{invoice.clientName || 'Client'}</Text>
            {invoice.clientAddress ? <Text style={styles.muted}>{invoice.clientAddress}</Text> : null}
            {invoice.clientEmail ? <Text style={styles.muted}>{invoice.clientEmail}</Text> : null}
          </View>
          <View style={styles.metaBox}>
            <View style={styles.metaLine}>
              <Text style={styles.muted}>Issued</Text>
              <Text style={styles.metaValue}>{formatDate(invoice.issueDate)}</Text>
            </View>
            <View style={styles.metaLine}>
              <Text style={styles.muted}>Due</Text>
              <Text style={styles.metaValue}>{formatDate(invoice.dueDate)}</Text>
            </View>
            <View style={styles.metaLine}>
              <Text style={styles.muted}>Currency</Text>
              <Text style={styles.metaValue}>{invoice.currency}</Text>
            </View>
          </View>
        </View>

        <View style={styles.tableHead}>
          <Text style={[styles.th, styles.colDesc]}>Description</Text>
          <Text style={[styles.th, styles.colQty]}>Qty</Text>
          <Text style={[styles.th, styles.colPrice]}>Unit price</Text>
          <Text style={[styles.th, styles.colAmt]}>Amount</Text>
        </View>
        {invoice.items.map((it) => (
          <View style={styles.row} key={it.id}>
            <Text style={styles.colDesc}>{it.description || 'Item'}</Text>
            <Text style={styles.colQty}>{it.quantity}</Text>
            <Text style={styles.colPrice}>{formatMoney(it.unitPrice, invoice.currency)}</Text>
            <Text style={styles.colAmt}>{formatMoney(it.quantity * it.unitPrice, invoice.currency)}</Text>
          </View>
        ))}

        {stamp ? (
          <View style={styles.stampRow}>
            <View style={[styles.stamp, { borderColor: stamp.color }]}>
              <Text style={[styles.stampText, { color: stamp.color }]}>{stamp.text}</Text>
            </View>
          </View>
        ) : null}
        <View style={styles.totals}>
          <View style={styles.totalLine}>
            <Text style={styles.muted}>Subtotal</Text>
            <Text>{formatMoney(t.subtotal, invoice.currency)}</Text>
          </View>
          {t.tax > 0 ? (
            <View style={styles.totalLine}>
              <Text style={styles.muted}>Tax ({invoice.taxRate}%)</Text>
              <Text>{formatMoney(t.tax, invoice.currency)}</Text>
            </View>
          ) : null}
          {t.paid > 0 ? (
            <>
              <View style={styles.totalLine}>
                <Text style={styles.muted}>Paid</Text>
                <Text>-{formatMoney(t.paid, invoice.currency)}</Text>
              </View>
              <View style={styles.totalLine}>
                <Text style={styles.muted}>Balance due</Text>
                <Text>{formatMoney(t.balance, invoice.currency)}</Text>
              </View>
            </>
          ) : null}
          <View style={styles.grand}>
            <Text style={styles.grandLabel}>Total due</Text>
            <Text style={styles.grandValue}>{formatMoney(t.paid > 0 ? t.balance : t.total, invoice.currency)}</Text>
          </View>
        </View>

        {invoice.notes ? <Text style={styles.notes}>{invoice.notes}</Text> : null}
        <Footer invoice={invoice} />
      </Page>
    </Document>
  )
}

export function ReceiptPdf({ invoice, payment }: { invoice: Invoice; payment: Payment }) {
  const t = calcTotals(invoice)
  const balance = balanceAfterPayment(invoice, payment.id)
  const accent = invoice.accent || '#315CFF'
  return (
    <Document title={payment.receiptNumber} author={invoice.businessName || undefined}>
      <Page size="A4" style={styles.page}>
        <View style={[styles.topBar, { backgroundColor: accent }]} />
        <View style={styles.headerRow}>
          <BusinessBlock invoice={invoice} />
          <View>
            <Text style={styles.docTitle}>Receipt</Text>
            <Text style={styles.docNumber}>{payment.receiptNumber}</Text>
          </View>
        </View>

        <View style={[styles.receiptBand, { backgroundColor: '#0E9F7A' }]}>
          <View>
            <Text style={styles.receiptBandLabel}>Payment received — thank you</Text>
            <Text style={styles.receiptBandAmount}>{formatMoney(payment.amount, invoice.currency)}</Text>
          </View>
          <Text style={styles.receiptBandRight}>{balance <= 0.005 ? 'Paid in full' : 'Part payment'}</Text>
        </View>

        <View style={{ marginTop: 18 }}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Receipt</Text>
            <Text style={styles.detailValue}>{payment.receiptNumber}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Invoice</Text>
            <Text style={styles.detailValue}>{invoice.number}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Received from</Text>
            <Text style={styles.detailValue}>{invoice.clientName || 'Client'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment date</Text>
            <Text style={styles.detailValue}>{formatDate(payment.paidAt)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Method</Text>
            <Text style={styles.detailValue}>{METHOD_LABELS[payment.method] ?? payment.method}</Text>
          </View>
          {payment.reference ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Reference</Text>
              <Text style={styles.detailValue}>{payment.reference}</Text>
            </View>
          ) : null}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Invoice total</Text>
            <Text style={styles.detailValue}>{formatMoney(t.total, invoice.currency)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total paid so far</Text>
            <Text style={styles.detailValue}>{formatMoney(t.paid, invoice.currency)}</Text>
          </View>
          <View style={[styles.detailRow, { borderBottom: '1.2px solid #17233b' }]}>
            <Text style={styles.detailLabel}>Balance remaining</Text>
            <Text style={[styles.detailValue, { color: balance <= 0.005 ? '#0E9F7A' : '#17233b' }]}>
              {formatMoney(balance, invoice.currency)}
            </Text>
          </View>
        </View>

        <View style={styles.tableHead}>
          <Text style={[styles.th, styles.colDesc]}>Invoice items</Text>
          <Text style={[styles.th, styles.colQty]}>Qty</Text>
          <Text style={[styles.th, styles.colPrice]}>Unit price</Text>
          <Text style={[styles.th, styles.colAmt]}>Amount</Text>
        </View>
        {invoice.items.map((it) => (
          <View style={styles.row} key={it.id}>
            <Text style={styles.colDesc}>{it.description || 'Item'}</Text>
            <Text style={styles.colQty}>{it.quantity}</Text>
            <Text style={styles.colPrice}>{formatMoney(it.unitPrice, invoice.currency)}</Text>
            <Text style={styles.colAmt}>{formatMoney(it.quantity * it.unitPrice, invoice.currency)}</Text>
          </View>
        ))}

        {invoice.notes ? <Text style={styles.notes}>{invoice.notes}</Text> : null}
        <Footer invoice={invoice} />
      </Page>
    </Document>
  )
}

export async function generatePdfBlob(
  kind: 'invoice' | 'receipt',
  invoice: Invoice,
  payment?: Payment,
): Promise<Blob> {
  const doc = kind === 'receipt' && payment ? <ReceiptPdf invoice={invoice} payment={payment} /> : <InvoicePdf invoice={invoice} />
  return pdf(doc).toBlob()
}
