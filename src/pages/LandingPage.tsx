import { Link } from 'react-router-dom';

const FEATURES = [
  {
    icon: '🤖',
    title: 'AI Legal Q&A',
    desc: 'Ask any legal question and get instant, cited answers grounded in Indian law — IPC, RTI, Consumer Protection Act and more.',
    color: '#6d5ff5',
  },
  {
    icon: '🔍',
    title: 'AI Case Triage',
    desc: 'Describe your situation and our AI instantly classifies it, scores urgency, and routes you to the right legal domain.',
    color: '#f59e0b',
  },
  {
    icon: '👩‍⚖️',
    title: 'Lawyer Marketplace',
    desc: 'Browse AI-matched verified advocates ranked by domain expertise and urgency score. Book a consultation in one click.',
    color: '#10b981',
  },
  {
    icon: '💬',
    title: 'Secure Consultation Rooms',
    desc: 'Private, end-to-end rooms for client-lawyer dialogue — with transcript history and AI-assisted note-taking.',
    color: '#a855f7',
  },
  {
    icon: '🛡️',
    title: 'Guardian Audit',
    desc: 'AI compliance scanner that detects off-platform bypass attempts and auto-generates structured case briefs.',
    color: '#3b82f6',
  },
  {
    icon: '⚖️',
    title: 'SDG 16.3 Aligned',
    desc: 'Built to advance equal access to justice for all — free, multilingual, and designed for underserved communities.',
    color: '#ec4899',
  },
];

const ACTS = [
  { title: 'IPC 1860', desc: 'Indian Penal Code', domain: 'Criminal Law', color: 'lx-badge-criminal' },
  { title: 'CrPC 1973', desc: 'Code of Criminal Procedure', domain: 'Criminal Law', color: 'lx-badge-criminal' },
  { title: 'TPA 1882', desc: 'Transfer of Property Act', domain: 'Property Law', color: 'lx-badge-property' },
  { title: 'HMA 1955', desc: 'Hindu Marriage Act', domain: 'Family Law', color: 'lx-badge-family' },
  { title: 'CPA 2019', desc: 'Consumer Protection Act', domain: 'Consumer Law', color: 'lx-badge-consumer' },
  { title: 'RTI 2005', desc: 'Right to Information Act', domain: 'RTI', color: 'lx-badge-rti' },
];

export default function LandingPage() {
  return (
    <div className="lx-page" style={{ overflowX: 'hidden' }}>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section style={{ position: 'relative', padding: '80px 24px 100px', textAlign: 'center', overflow: 'hidden' }}>
        {/* Blobs */}
        <div className="lx-blob" style={{ width: 500, height: 500, top: -150, left: -100, background: 'rgba(109,95,245,0.18)' }} />
        <div className="lx-blob" style={{ width: 400, height: 400, bottom: -100, right: -80, background: 'rgba(245,158,11,0.12)' }} />

        <div style={{ position: 'relative', zIndex: 1, maxWidth: 720, margin: '0 auto' }}>
          {/* SDG badge */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
            <div className="lx-sdg">
              <span>🌏</span>
              <span>Aligned with UN SDG 16.3 — Equal Access to Justice</span>
            </div>
          </div>

          <h1 style={{ fontSize: 'clamp(32px, 6vw, 60px)', fontWeight: 900, lineHeight: 1.1, marginBottom: 20, letterSpacing: '-0.03em', color: 'var(--lx-text)' }}>
            Legal Aid for Every{' '}
            <span className="lx-gradient-text">Indian Citizen</span>
          </h1>
          <p style={{ fontSize: 'clamp(15px, 2.5vw, 18px)', color: 'var(--lx-text-muted)', lineHeight: 1.65, marginBottom: 36, maxWidth: 580, margin: '0 auto 36px' }}>
            LexAid combines RAG-powered AI with a verified lawyer marketplace to make
            Indian legal knowledge accessible, affordable, and instant — for everyone.
          </p>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/chat" className="lx-btn lx-btn-primary" style={{ textDecoration: 'none', padding: '12px 28px', fontSize: 15 }}>
              ⚖️ Ask Legal AI Free
            </Link>
            <Link to="/consult" className="lx-btn lx-btn-ghost" style={{ textDecoration: 'none', padding: '12px 28px', fontSize: 15 }}>
              🔍 Get Legal Help
            </Link>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 32, justifyContent: 'center', marginTop: 56, flexWrap: 'wrap' }}>
            {[['6', 'Legal Acts'], ['30+', 'Knowledge Chunks'], ['10', 'Verified Lawyers'], ['Free', 'Always']].map(([val, label]) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div className="lx-gradient-text" style={{ fontSize: 28, fontWeight: 900 }}>{val}</div>
                <div style={{ fontSize: 12, color: 'var(--lx-text-subtle)', marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section style={{ padding: '80px 24px', background: 'rgba(255,255,255,0.01)' }}>
        <div className="lx-container">
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <span className="lx-badge lx-badge-primary" style={{ marginBottom: 12 }}>Features</span>
            <h2 style={{ fontSize: 'clamp(24px, 4vw, 36px)', fontWeight: 800, color: 'var(--lx-text)', marginTop: 8 }}>
              Everything You Need for{' '}
              <span className="lx-gradient-text">Legal Justice</span>
            </h2>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 20,
          }}>
            {FEATURES.map((f) => (
              <div key={f.title} className="lx-feature-card">
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: `${f.color}22`,
                  border: `1px solid ${f.color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20, marginBottom: 14,
                }}>
                  {f.icon}
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--lx-text)', marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.65, margin: 0 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Knowledge Base ───────────────────────────────────── */}
      <section style={{ padding: '80px 24px' }}>
        <div className="lx-container">
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <h2 style={{ fontSize: 'clamp(22px, 4vw, 32px)', fontWeight: 800, color: 'var(--lx-text)', marginBottom: 8 }}>
              Grounded in{' '}
              <span className="lx-gradient-text">Indian Law</span>
            </h2>
            <p style={{ color: 'var(--lx-text-muted)', fontSize: 14 }}>
              All AI answers cite real sections from these verified legal acts
            </p>
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 16,
          }}>
            {ACTS.map((a) => (
              <div key={a.title} className="lx-card" style={{ padding: '18px 20px' }}>
                <span className={`lx-badge ${a.color}`} style={{ marginBottom: 8, display: 'inline-block' }}>
                  {a.domain}
                </span>
                <div style={{ fontWeight: 700, color: 'var(--lx-text)', fontSize: 15 }}>{a.title}</div>
                <div style={{ fontSize: 12, color: 'var(--lx-text-muted)', marginTop: 4 }}>{a.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section style={{ padding: '80px 24px', textAlign: 'center' }}>
        <div className="lx-card" style={{
          maxWidth: 640, margin: '0 auto', padding: '48px 40px',
          background: 'linear-gradient(135deg, rgba(109,95,245,0.15), rgba(245,158,11,0.1))',
        }}>
          <h2 style={{ fontSize: 'clamp(22px, 4vw, 32px)', fontWeight: 800, color: 'var(--lx-text)', marginBottom: 12 }}>
            Ready to get legal help?
          </h2>
          <p style={{ color: 'var(--lx-text-muted)', fontSize: 14, marginBottom: 28 }}>
            Start for free. No registration required for the AI chat.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/chat" className="lx-btn lx-btn-primary" style={{ textDecoration: 'none', padding: '12px 28px' }}>
              Ask Legal AI →
            </Link>
            <Link to="/login" className="lx-btn lx-btn-ghost" style={{ textDecoration: 'none', padding: '12px 28px' }}>
              Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* ── Pricing ──────────────────────────────────────────── */}
      <section style={{ padding: '80px 24px', background: 'var(--lx-elevated)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--lx-primary)', marginBottom: 8 }}>
              Simple, Transparent Pricing
            </div>
            <h2 style={{ fontSize: 'clamp(22px, 4vw, 32px)', fontWeight: 800, margin: '0 0 12px 0' }}>
              Three Ways to Access Legal Help
            </h2>
            <p style={{ color: 'var(--lx-text-muted)', fontSize: 15, maxWidth: 540, margin: '0 auto' }}>
              Choose the right plan for your needs. Pay only for what you use, or subscribe for unlimited access.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, alignItems: 'stretch' }}>

            {/* Card 1 — Pay-per-Consultation */}
            <div className="lx-card" style={{ padding: '32px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ fontSize: 36 }}>👩‍⚖️</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--lx-text-muted)', marginBottom: 4 }}>
                  Pay-per-Consultation
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--lx-text)' }}>
                  ₹499<span style={{ fontSize: 14, fontWeight: 400, color: 'var(--lx-text-muted)' }}> /session</span>
                </div>
              </div>
              <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.65, margin: 0 }}>
                Book a one-on-one video consultation with a verified lawyer. Fee is held in escrow and only released after a successful session.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {['✅ Verified lawyer assigned', '✅ Escrow-protected payment', '✅ Full refund if lawyer cancels', '✅ Compliance-monitored session'].map((f) => (
                  <li key={f} style={{ fontSize: 13, color: 'var(--lx-text)' }}>{f}</li>
                ))}
              </ul>
              <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                <Link to="/consult" className="lx-btn lx-btn-primary" style={{ textDecoration: 'none', display: 'block', textAlign: 'center', padding: '11px 0' }}>
                  Book a Consultation →
                </Link>
              </div>
            </div>

            {/* Card 2 — Monthly Subscription (highlighted) */}
            <div className="lx-card" style={{
              padding: '32px 28px', display: 'flex', flexDirection: 'column', gap: 16,
              border: '2px solid var(--lx-primary)',
              boxShadow: '0 8px 32px rgba(99,102,241,0.18)',
              position: 'relative',
            }}>
              <div style={{
                position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
                background: 'var(--lx-primary)', color: '#fff',
                fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em',
                padding: '4px 14px', borderRadius: 20,
              }}>
                Most Popular
              </div>
              <div style={{ fontSize: 36 }}>💎</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--lx-primary)', marginBottom: 4 }}>
                  Monthly Subscription
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--lx-text)' }}>
                  ₹299<span style={{ fontSize: 14, fontWeight: 400, color: 'var(--lx-text-muted)' }}> /month</span>
                </div>
              </div>
              <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.65, margin: 0 }}>
                Unlimited AI legal chat with citations, plus one free video consultation included every month.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {['✅ Unlimited AI chat queries', '✅ 1 free consultation/month', '✅ Priority lawyer matching', '✅ Cancel anytime'].map((f) => (
                  <li key={f} style={{ fontSize: 13, color: 'var(--lx-text)' }}>{f}</li>
                ))}
              </ul>
              <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                <Link to="/subscribe" className="lx-btn lx-btn-primary" style={{ textDecoration: 'none', display: 'block', textAlign: 'center', padding: '11px 0' }}>
                  Subscribe — ₹299/mo →
                </Link>
              </div>
            </div>

            {/* Card 3 — Document Review */}
            <div className="lx-card" style={{ padding: '32px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ fontSize: 36 }}>📄</div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--lx-text-muted)', marginBottom: 4 }}>
                  Document Review
                </div>
                <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--lx-text)' }}>
                  ₹499<span style={{ fontSize: 14, fontWeight: 400, color: 'var(--lx-text-muted)' }}> /document</span>
                </div>
              </div>
              <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.65, margin: 0 }}>
                Upload a contract, property document, or legal notice. A verified lawyer reviews it and delivers written feedback within 24–48 hours.
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {['✅ PDF & image support', '✅ Written lawyer feedback', '✅ Contracts, RTI, property deeds', '✅ Secure, private upload'].map((f) => (
                  <li key={f} style={{ fontSize: 13, color: 'var(--lx-text)' }}>{f}</li>
                ))}
              </ul>
              <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                <Link to="/documents/review" className="lx-btn lx-btn-primary" style={{ textDecoration: 'none', display: 'block', textAlign: 'center', padding: '11px 0' }}>
                  Submit for Review →
                </Link>
              </div>
            </div>

          </div>

          {/* Free tier note */}
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 32 }}>
            💡 AI chat is <strong>free for 5 queries/day</strong> — no account needed. Subscribe for unlimited access.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        padding: '24px',
        borderTop: '1px solid var(--lx-border)',
        textAlign: 'center',
        color: 'var(--lx-text-subtle)',
        fontSize: 12,
      }}>
        ⚖️ LexAid — AI Legal Aid for India &nbsp;·&nbsp; Built for SDG 16.3 &nbsp;·&nbsp; Not a substitute for professional legal advice
      </footer>
    </div>
  );
}
