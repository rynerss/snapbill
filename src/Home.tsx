import { useState, type CSSProperties } from 'react'
import { I } from './icons'
import { LOGO_SRC, formatMoney } from './lib'
import { NOWPAYMENTS_SUPPORT_URL, PAYSTACK_SUPPORT_URL } from './support'

function DemoCard({ onCreate }: { onCreate: () => void }) {
  const [paid, setPaid] = useState(false)
  const total = 656250
  const accent = { '--accent': '#315CFF' } as CSSProperties
  return (
    <div className="demo-wrap" aria-label="Interactive demo: invoice becomes a receipt when payment is recorded">
      <div className="demo-glow" />
      <div className="demo-card">
        <div className="paper" style={accent}>
          {!paid ? (
            <div className="demo-face" key="invoice">
              <div className="paper-top">
                <div>
                  <div className="paper-biz">Danen Design Studio</div>
                  <div className="paper-muted">hello@danen.design</div>
                </div>
                <div className="paper-doctitle">
                  <div className="t" style={{ fontSize: 21 }}>Invoice</div>
                  <div className="n">INV-001</div>
                </div>
              </div>
              <div style={{ marginTop: 18 }}>
                <div className="paper-label">Billed to</div>
                <div className="paper-client">Adaeze Okafor</div>
              </div>
              <div style={{ marginTop: 14 }}>
                <div className="demo-row"><span>Brand identity design</span><b>{formatMoney(250000, 'NGN')}</b></div>
                <div className="demo-row"><span>Landing page × 2</span><b>{formatMoney(360000, 'NGN')}</b></div>
                <div className="demo-row"><span className="paper-muted">Tax (7.5%)</span><span>{formatMoney(45750, 'NGN')}</span></div>
                <div className="demo-row demo-total"><span>Total due</span><b>{formatMoney(total, 'NGN')}</b></div>
              </div>
              <button className="btn btn-mint btn-block" style={{ marginTop: 16 }} onClick={() => setPaid(true)}>
                {I.check} Record payment — try it
              </button>
            </div>
          ) : (
            <div className="demo-face" key="receipt">
              <div className="receipt-band" style={{ marginTop: 4 }}>
                <div>
                  <div className="rl">Payment received — thank you</div>
                  <div className="ra">{formatMoney(total, 'NGN')}</div>
                </div>
                <div className="rf">Paid in full</div>
              </div>
              <div className="paper-details" style={{ marginTop: 10 }}>
                <div className="drow"><span className="dk">Receipt</span><span className="dv">RCT-001</span></div>
                <div className="drow"><span className="dk">Invoice</span><span className="dv">INV-001</span></div>
                <div className="drow"><span className="dk">Method</span><span className="dv">Bank transfer</span></div>
                <div className="drow"><span className="dk">Balance remaining</span><span className="dv mint">{formatMoney(0, 'NGN')}</span></div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={onCreate}>{I.plus} Make my own</button>
                <button className="btn" onClick={() => setPaid(false)}>Reset demo</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const FEATURES = [
  { icon: I.share, title: 'Shareable links', text: 'Every invoice and receipt gets a portable link. Clients open it instantly — no account, no app to install.' },
  { icon: I.receipt, title: 'Receipts in one tap', text: 'Record a full or partial payment and a numbered receipt is ready to print or send right away.' },
  { icon: I.printer, title: 'Print-ready PDFs', text: 'Clean, professional PDFs generated in your browser. No uploads, no watermarks, no waiting.' },
  { icon: I.image, title: 'Your branding', text: 'Add your logo, address, accent colour and default tax once in Settings — every document inherits it.' },
  { icon: I.lock, title: 'Private by design', text: 'Invoices live only in this browser\'s storage. Nothing is uploaded, tracked or sold. Ever.' },
  { icon: I.globe, title: '20 currencies', text: 'NGN, USD, EUR, GBP and more — with automatic tax, totals and balances that always reconcile.' },
]

const FAQS = [
  {
    q: 'Is SnapBill really free?',
    a: 'Yes. There are no accounts, plans or fees — the app runs entirely in your browser. If it saves you time, you can optionally buy the developer a coffee via Paystack or NOWPayments.',
  },
  {
    q: 'Where does my data live?',
    a: 'Only on this device, in your browser\'s local storage. Invoices, receipts and settings never leave your browser unless you explicitly share a link or download a PDF. Download PDFs of anything you must keep, because clearing browser data erases local copies.',
  },
  {
    q: 'Does my client need an account?',
    a: 'No. Send them the share link or the PDF — it opens straight away in any browser. They can print or save it without signing up for anything.',
  },
  {
    q: 'Can I print or save invoices as PDFs?',
    a: 'Yes — PDFs are generated locally in your browser with a print-friendly layout, including your logo and branding. Receipts work exactly the same way.',
  },
  {
    q: 'Are share links safe?',
    a: 'A share link carries the document inside the URL itself, compressed — that is also how it works with no server. Anyone who has the link can open that one document, so only send links to the intended recipient. Logos appear in PDFs but are kept out of links to keep them short.',
  },
]

export default function HomePage({ onCreate, onSupport }: { onCreate: () => void; onSupport: () => void }) {
  return (
    <div className="home-page">
      <header className="home-nav">
        <button
          className="brand"
          aria-label="SnapBill home"
          onClick={() => {
            window.location.hash = '#/'
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        >
          <span className="brand-mark"><img src={LOGO_SRC} alt="SnapBill logo" /></span>
          <span>
            <span className="brand-name">SnapBill</span>
            <span className="brand-sub" style={{ display: 'block' }}>Invoices in a snap. Paid by link.</span>
          </span>
        </button>
        <nav className="home-nav-links" aria-label="Home page">
          <a className="home-nav-link" href="#how">How it works</a>
          <a className="home-nav-link" href="#features">Features</a>
          <a className="home-nav-link" href="#faq">FAQ</a>
        </nav>
        <div className="btn-row" style={{ flexShrink: 0 }}>
          <button className="btn btn-sm btn-ghost" onClick={onSupport}>{I.coffee}<span className="btn-label">Coffee</span></button>
          <button className="btn btn-sm btn-primary" onClick={onCreate}>Create invoice</button>
        </div>
      </header>

      <section className="home-hero">
        <div className="hero-copy">
          <div className="eyebrow">No login · No account · No fees</div>
          <h1 className="hero-title">Invoices in a snap.<br /><span className="hero-accent">Paid by link.</span></h1>
          <p className="hero-sub">
            Create a professional invoice in seconds, send it as a link or PDF, and issue a
            numbered receipt the moment payment lands. Everything stays on your device —
            nothing to sign up for, nothing uploaded.
          </p>
          <div className="hero-ctas">
            <button className="btn btn-primary" onClick={onCreate}>{I.plus} Create an invoice</button>
            <a className="btn" href="#how">{I.arrowRight} See how it works</a>
          </div>
          <div className="hero-pills">
            <span>{I.check} Free forever</span>
            <span>{I.lock} Private by design</span>
            <span>{I.receipt} Receipts included</span>
          </div>
        </div>
        <DemoCard onCreate={onCreate} />
      </section>

      <section id="how" className="home-section">
        <div className="eyebrow">How it works</div>
        <h2 className="home-h2">From blank page to paid in three taps</h2>
        <div className="steps-grid">
          <div className="panel step-card">
            <span className="step-num">1</span>
            <h3 className="step-title"><span className="sec-ico">{I.file}</span>Create</h3>
            <p className="hint">Add your client, line items and tax. Totals, balances and due-date urgency calculate themselves.</p>
          </div>
          <div className="panel step-card">
            <span className="step-num">2</span>
            <h3 className="step-title"><span className="sec-ico">{I.share}</span>Send</h3>
            <p className="hint">Copy a share link, email it, print it, or download a polished PDF with your branding. Your client needs no account.</p>
          </div>
          <div className="panel step-card">
            <span className="step-num">3</span>
            <h3 className="step-title"><span className="sec-ico">{I.receipt}</span>Get paid</h3>
            <p className="hint">Record the payment — full or partial — and a numbered receipt is issued instantly, ready to print or share.</p>
          </div>
        </div>
      </section>

      <section id="features" className="home-section">
        <div className="eyebrow">Features</div>
        <h2 className="home-h2">Everything you need. Nothing you don&apos;t.</h2>
        <div className="features-grid">
          {FEATURES.map((f) => (
            <div className="panel feature-tile" key={f.title}>
              <span className="sec-ico">{f.icon}</span>
              <h3 className="step-title">{f.title}</h3>
              <p className="hint">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="support" className="panel support-strip">
        <span className="sec-ico support-ico">{I.coffee}</span>
        <div className="grow">
          <h2 className="step-title" style={{ fontSize: 19 }}>Free forever — powered by coffee</h2>
          <p className="hint" style={{ margin: '4px 0 0' }}>SnapBill costs nothing and tracks nothing. If it saved you time, a coffee keeps it going.</p>
        </div>
        <div className="btn-row">
          <a className="btn btn-primary" href={PAYSTACK_SUPPORT_URL} target="_blank" rel="noopener noreferrer">{I.cash} Paystack (NGN)</a>
          <a className="btn" style={{ background: 'linear-gradient(140deg, #f7931a, #e07b00)', borderColor: 'rgba(255,255,255,0.35)', color: '#fff' }} href={NOWPAYMENTS_SUPPORT_URL} target="_blank" rel="noopener noreferrer">{I.coffee} NOWPayments (Crypto)</a>
        </div>
      </section>

      <section id="faq" className="home-section">
        <div className="eyebrow">FAQ</div>
        <h2 className="home-h2">Good questions</h2>
        <div className="panel faq-list">
          {FAQS.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="home-footer">
        <div className="brand" style={{ cursor: 'default' }}>
          <span className="brand-mark"><img src={LOGO_SRC} alt="" /></span>
          <span>
            <span className="brand-name">SnapBill</span>
            <span className="brand-sub" style={{ display: 'block' }}>Invoices in a snap. Paid by link.</span>
          </span>
        </div>
        <nav className="home-foot-links" aria-label="Footer">
          <button className="btn btn-sm btn-ghost" onClick={onCreate}>{I.plus} Create invoice</button>
          <a className="btn btn-sm btn-ghost" href="https://github.com/rynerss/snapbill" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a className="btn btn-sm btn-ghost" href={PAYSTACK_SUPPORT_URL} target="_blank" rel="noopener noreferrer">{I.cash} Paystack</a>
          <a className="btn btn-sm btn-ghost" href={NOWPAYMENTS_SUPPORT_URL} target="_blank" rel="noopener noreferrer">{I.coffee} NOWPayments</a>
        </nav>
        <p className="foot-note" style={{ width: '100%', margin: 0 }}>Free forever · No login · Your data stays on your device.</p>
      </footer>
    </div>
  )
}
