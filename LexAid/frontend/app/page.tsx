import Link from 'next/link';
import Navbar from '@/components/Navbar';

const FEATURES = [
  {
    icon: '🧠',
    title: 'RAG-Powered Legal Q&A',
    desc: 'Ask any legal question and receive answers grounded in actual Indian legislation — Consumer Protection Act, IPC, RTI, CrPC, and more.',
  },
  {
    icon: '🔍',
    title: 'AI Legal Triage',
    desc: 'Describe your problem in plain language. Our AI classifies it into the right legal domain and summarises the key issues.',
  },
  {
    icon: '👩‍⚖️',
    title: 'Lawyer Marketplace',
    desc: 'Get matched with verified, specialised lawyers ranked by relevance. View profiles, experience, and match scores instantly.',
  },
  {
    icon: '🔒',
    title: 'Private Consultations',
    desc: 'Secure, anonymised consultation rooms with Guardian Audit — ensuring your consultation stays on-platform and professional.',
  },
];

const STATS = [
  { value: '10,000+', label: 'Questions Answered' },
  { value: '500+', label: 'Verified Lawyers' },
  { value: '4+', label: 'Legal Domains' },
  { value: 'Free', label: 'Forever' },
];

export default function LandingPage() {
  return (
    <div className="page-content">
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="hero">
        <div
          className="hero-eyebrow"
          style={{ animationFillMode: 'forwards' }}
        >
          🇮🇳 Legal Aid for Every Indian Citizen
        </div>

        <h1 className="hero-title" style={{ animationFillMode: 'forwards' }}>
          Equal Justice for{' '}
          <span className="gradient-text">Every Indian</span>
        </h1>

        <p className="hero-subtitle" style={{ animationFillMode: 'forwards' }}>
          Free, AI-powered legal information grounded in Indian law. Get instant
          answers, intelligent case triage, and connect with verified lawyers —
          all in one platform.
        </p>

        <div className="hero-actions" style={{ animationFillMode: 'forwards' }}>
          <Link href="/consult" className="btn btn-accent btn-lg">
            🚀 Start Free Consultation
          </Link>
          <Link href="/chat" className="btn btn-ghost btn-lg">
            💬 Ask Legal Question
          </Link>
        </div>

        {/* SDG badge */}
        <div style={{ marginTop: 48 }}>
          <div className="sdg-banner">
            <span style={{ fontSize: 20 }}>🌐</span>
            <span>Supporting SDG 16.3 — Equal Access to Justice for All</span>
          </div>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="text-center" style={{ marginBottom: 8 }}>
            <span className="badge badge-primary">Platform Features</span>
          </div>
          <h2
            style={{
              textAlign: 'center',
              fontSize: 'clamp(24px, 4vw, 40px)',
              marginBottom: 12,
            }}
          >
            Everything You Need, <span className="gradient-text">Free</span>
          </h2>
          <p
            style={{
              textAlign: 'center',
              color: 'var(--text-muted)',
              maxWidth: 540,
              margin: '0 auto',
            }}
          >
            LexAid combines cutting-edge AI with India&apos;s legal framework to
            democratise access to justice.
          </p>

          <div className="features-grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="glass-card feature-card">
                <span className="feature-icon">{f.icon}</span>
                <h3 className="feature-title">{f.title}</h3>
                <p className="feature-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats ──────────────────────────────────────────────── */}
      <section className="section-sm">
        <div className="container">
          <div className="glass-card-flat stats-bar">
            {STATS.map((s) => (
              <div key={s.label} className="stat-item">
                <div className="stat-value gradient-text-gold">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it Works ───────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <h2
            style={{
              textAlign: 'center',
              fontSize: 'clamp(22px, 3vw, 36px)',
              marginBottom: 48,
            }}
          >
            How <span className="gradient-text">LexAid</span> Works
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 24,
            }}
          >
            {[
              { step: '01', icon: '💬', title: 'Ask a Question', desc: 'Type your legal query in plain English or Hindi.' },
              { step: '02', icon: '🧠', title: 'AI Analyses', desc: 'Our RAG engine searches verified Indian legal acts to ground every answer.' },
              { step: '03', icon: '⚖️', title: 'Get Matched', desc: 'AI triages your case and recommends the right type of lawyer.' },
              { step: '04', icon: '🤝', title: 'Consult Privately', desc: 'Book a secure consultation room with a verified lawyer.' },
            ].map((step) => (
              <div
                key={step.step}
                className="glass-card"
                style={{ padding: '24px 20px', textAlign: 'center' }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: 'var(--primary-glow)',
                    letterSpacing: '0.15em',
                    marginBottom: 12,
                  }}
                >
                  STEP {step.step}
                </div>
                <div style={{ fontSize: 36, marginBottom: 12 }}>{step.icon}</div>
                <h3 style={{ fontSize: 16, marginBottom: 8 }}>{step.title}</h3>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ─────────────────────────────────────────── */}
      <section className="section-sm">
        <div className="container">
          <div
            className="glass-card"
            style={{ padding: '48px 32px', textAlign: 'center' }}
          >
            <h2 style={{ fontSize: 'clamp(22px, 3vw, 36px)', marginBottom: 16 }}>
              Ready to get <span className="gradient-text">legal clarity</span>?
            </h2>
            <p
              style={{
                color: 'var(--text-muted)',
                marginBottom: 28,
                maxWidth: 480,
                margin: '0 auto 28px',
              }}
            >
              Join thousands of Indian citizens who have already found answers
              to their legal questions on LexAid.
            </p>
            <div
              style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}
            >
              <Link href="/login" className="btn btn-primary btn-lg">
                Create Free Account
              </Link>
              <Link href="/chat" className="btn btn-ghost btn-lg">
                Try Without Account →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────── */}
      <footer className="footer">
        <div className="container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 8,
              marginBottom: 16,
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            <span>⚖️</span>
            <span className="gradient-text">LexAid</span>
          </div>
          <p className="footer-disclaimer">
            <strong>Disclaimer:</strong> LexAid provides general legal information only, not legal
            advice. The information provided does not constitute a lawyer-client relationship.
            For specific legal matters, please consult a qualified advocate. LexAid is a free
            public service aligned with the United Nations Sustainable Development Goal 16.3
            — Equal Access to Justice for All.
          </p>
          <p
            style={{
              fontSize: 12,
              color: 'var(--text-subtle)',
              marginTop: 16,
            }}
          >
            © 2024 LexAid · Built for India · SDG 16.3
          </p>
        </div>
      </footer>
    </div>
  );
}
