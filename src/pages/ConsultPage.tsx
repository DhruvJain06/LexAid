import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import TriageForm from '@/components/lexaid/TriageForm';
import type { TriageResult } from '@/lib/lexaid-api';
import { DOMAIN_COLORS, getSession } from '@/lib/lexaid-api';
import { useLanguage } from '@/contexts/LanguageContext';

export default function ConsultPage() {
  const navigate = useNavigate();
  const session = getSession();
  const isLoggedIn = !!session.token;
  const { t } = useLanguage();
  const [result, setResult] = useState<TriageResult | null>(null);
  const [problem, setProblem] = useState('');

  const handleResult = (r: TriageResult, description: string) => {
    setResult(r);
    setProblem(description);
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 100);
  };

  const confidencePct = result ? Math.round(result.confidence * 100) : 0;

  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <span className="lx-badge lx-badge-primary" style={{ marginBottom: 12, display: 'inline-block' }}>{t('triage.badge')}</span>
          <h1 style={{ fontSize: 'clamp(22px, 4vw, 34px)', fontWeight: 800, color: 'var(--lx-text)', marginBottom: 10 }}>
            {t('triage.title').split('Legal Problem')[0]}
            <span className="lx-gradient-text">Legal Problem</span>
          </h1>
          <p style={{ color: 'var(--lx-text-muted)', fontSize: 14, lineHeight: 1.65 }}>
            {t('triage.subtitle')}
          </p>
        </div>

        {/* ── AUTH GATE ───────────────────────────────────────────── */}
        {!isLoggedIn ? (
          <div className="lx-card" style={{
            padding: '40px 32px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
          }}>
            <div style={{ fontSize: 52, lineHeight: 1 }}>🔐</div>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--lx-text)', margin: '0 0 8px' }}>
                Sign in to Get Help
              </h2>
              <p style={{ fontSize: 14, color: 'var(--lx-text-muted)', lineHeight: 1.65, maxWidth: 400, margin: '0 auto' }}>
                A free account is required before you can access the AI triage and connect with a verified lawyer. Your information stays private and secure.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Link
                to="/login?tab=register&next=/consult"
                className="lx-btn lx-btn-accent"
                style={{ textDecoration: 'none', minWidth: 160 }}
              >
                🚀 Create Free Account
              </Link>
              <Link
                to="/login?next=/consult"
                className="lx-btn lx-btn-ghost"
                style={{ textDecoration: 'none', minWidth: 140 }}
              >
                Log In
              </Link>
            </div>
            <p style={{ fontSize: 12, color: 'var(--lx-text-subtle)', margin: 0 }}>
              Already using LexAid? Log in above to continue.
            </p>
          </div>
        ) : (
          <>
            {/* Form card */}
            <div className="lx-card" style={{ padding: '24px 20px', marginBottom: 20 }}>
              <TriageForm onResult={handleResult} />
            </div>

            {/* Result */}
            {result && (
              <div className="lx-card" style={{ padding: '24px 20px' }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--lx-text)', marginBottom: 20 }}>
                  {t('triage.analysisComplete')}
                </h2>

                {/* Domain */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <span style={{ fontSize: 13, color: 'var(--lx-text-muted)', fontWeight: 600 }}>{t('triage.domainDetected')}</span>
                  <span className={`lx-badge ${DOMAIN_COLORS[result.domain] ?? 'lx-badge-muted'}`} style={{ fontSize: 13, padding: '4px 12px' }}>
                    {result.domain}
                  </span>
                </div>

                {/* Confidence */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: 'var(--lx-text-muted)', fontWeight: 600 }}>{t('triage.aiConfidence')}</span>
                    <span style={{
                      fontSize: 13, fontWeight: 800,
                      color: confidencePct >= 80 ? 'var(--lx-success)' : confidencePct >= 60 ? 'var(--lx-accent)' : 'var(--lx-danger)',
                    }}>
                      {confidencePct}%
                    </span>
                  </div>
                  <div className="lx-conf-bg">
                    <div className="lx-conf-fill" style={{ width: `${confidencePct}%` }} />
                  </div>
                </div>

                {/* Summary */}
                <div style={{
                  padding: '12px 14px',
                  background: 'rgba(255,255,255,0.04)',
                  borderRadius: 10,
                  border: '1px solid var(--lx-border)',
                  marginBottom: 20,
                }}>
                  <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.65, margin: 0 }}>
                    <strong style={{ color: 'var(--lx-text)' }}>{t('triage.aiSummary')} </strong>
                    {result.summary}
                  </p>
                </div>

                {/* CTA */}
                <button
                  className="lx-btn lx-btn-accent"
                  style={{ width: '100%' }}
                  onClick={() => navigate(`/consult/results?domain=${encodeURIComponent(result.domain)}&problem=${encodeURIComponent(problem)}`)}
                >
                  👩‍⚖️ {t('triage.findLawyers').replace('→', '')} {result.domain} {t('triage.findLawyers').includes('→') ? '→' : ''}
                </button>
              </div>
            )}
          </>
        )}

        <p style={{ fontSize: 11, color: 'var(--lx-text-subtle)', textAlign: 'center', marginTop: 20, lineHeight: 1.6 }}>
          {t('disclaimer')}
        </p>
      </div>
    </div>
  );
}
