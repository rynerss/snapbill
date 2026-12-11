# SnapBill — urgent invoices & receipts

*Invoices in a snap. Paid by link.*

A mobile-first, glassmorphic invoice app. **No login, no backend, no tracking** —
everything is stored in your browser's local storage and PDFs are generated in-browser.

## Run it

```bash
npm install
npm run dev     # development server
npm run build   # production build into dist/
npm run preview # serve the production build
```

## What it does

- **Landing page** — a public home page at `#/` with an interactive invoice→receipt demo, features, FAQ and coffee-support links. First-time visitors land here; returning users (saved data or a previous visit) skip straight to the editor at `#/app`. Existing `#/s/…` share links are unaffected.
- **Invoice editor** — client, line items, tax, currency, dates, notes; totals
  calculate live and the draft autosaves to this device.
- **Live preview** — a clean paper-white document inside the frosted-glass
  workspace, with an urgency rail (due today / overdue / paid).
- **Record payment → receipt** — confirm a payment (full or partial) and a
  numbered receipt (`RCT-001`…) is created instantly with amount, method,
  optional reference, and the remaining balance.
- **Print / share receipts & invoices** — print or save as PDF, download the PDF,
  copy a portable share link, email via your mail app, or use the native share sheet.
- **History** — search invoices and receipts, reopen, duplicate, delete
  (deleting a receipt restores the invoice balance).
- **Brand settings** — business name/email/address, logo upload, accent colour,
  default currency / tax / payment term / notes; next invoice & receipt numbers.

## Sharing model (no server)

Share links (`#/s/…`) carry the whole document compressed (LZ-String) inside the
URL fragment — there is no server and nothing is uploaded. Anyone who has the
link can open the document, so only send links to the intended recipient. Logos
are included in PDFs/previews but omitted from links to keep URLs short.

## Support the developer ("buy us a coffee")

Static hosted payment pages — no backend, no keys in the app. Links live in
`src/support.ts`:

- Paystack (NGN): https://paystack.shop/pay/kqr2hgcj6r
- NOWPayments (crypto): https://nowpayments.io/donation/snapbill

The ☕ button in the app footer and Settings opens a sheet with both options.
Support links intentionally never appear on client PDFs or shared documents.

## Storage

Versioned `localStorage` keys: `snapbill.settings.v1`, `snapbill.invoices.v1`
(pre-rename `inovice.*` keys are migrated automatically on first load).
Clearing browser data erases them — download PDFs of anything you must keep.
