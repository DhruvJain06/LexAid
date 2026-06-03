import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import LawyerCard from '@/components/lexaid/LawyerCard';
import type { LawyerProfile } from '@/lib/lexaid-api';
import { getLawyersByDomain, getSession, DOMAIN_COLORS } from '@/lib/lexaid-api';

export default function ResultsPage() {
  const [searchParams] = useSearchParams();
  const domain  = searchParams.get('domain') ?? '';
  const problem = searchParams.get('problem') ?? '';
  const session = getSession();
  const isLoggedIn = !!session.token;

  const [lawyers, setLawyers] = useState<LawyerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    getLawyersByDomain(domain)
      .then((data) => setLawyers(Array.isArray(data) ? data : []))
      .catch((err: unknown) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [domain]);

  // Simple domain-match score for display ranking
  const scoreFor = (l: LawyerProfile) => {
    if (!domain) return 0.5;
    const specMatch = l.specialization.toLowerCase().includes(domain.toLowerCase()) ? 1 : 0;
    const secondary = l.secondary_specs.some((s) => s.toLowerCase().includes(domain.toLowerCase())) ? 0.5 : 0;
    const expBonus = Math.min(l.experience_years / 20, 0.3);
    return Math.min(specMatch * 0.7 + secondary * 0.2 + expBonus, 1);
  };

  const ranked = [...lawyers].sort((a, b) => scoreFor(b) - scoreFor(a));

  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div className="lx-container" style={{ padding: '48px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span className="lx-badge lx-badge-primary">Lawyer Marketplace</span>
            {domain && <span className={`lx-badge ${DOMAIN_COLORS[domain] ?? 'lx-badge-muted'}`}>{domain}</span>}
          </div>
          <h1 style={{ fontSize: 'clamp(20px, 4vw, 32px)', fontWeight: 800, color: 'var(--lx-text)', marginBottom: 6 }}>
            Top <span className="lx-gradient-text">{domain || 'All'}</span> Specialists
          </h1>
          {!loading && !error && (
            <p style={{ color: 'var(--lx-text-muted)', fontSize: 13 }}>
              {ranked.length} verified lawyer{ranked.length !== 1 ? 's' : ''} found — sorted by specialization match
            </p>
          )}
          {problem && (
            <div style={{ marginTop: 10, padding: '10px 14px', borderRadius: 10, background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', fontSize: 13, color: 'var(--lx-text-muted)', maxWidth: 600 }}>
              📝 Your problem: <em style={{ color: 'var(--lx-text)' }}>{problem.slice(0, 120)}{problem.length > 120 ? '…' : ''}</em>
            </div>
          )}
        </div>

        {/* Auth reminder */}
        {!isLoggedIn && !loading && ranked.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', background: 'rgba(109,95,245,0.1)', border: '1px solid rgba(109,95,245,0.3)', borderRadius: 12, marginBottom: 24, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 20 }}>🔐</span>
            <div style={{ flex: 1, minWidth: 180 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--lx-text)', marginBottom: 2 }}>Sign in to book a consultation</div>
              <div style={{ fontSize: 12, color: 'var(--lx-text-muted)' }}>You need a free account to book a lawyer.</div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <Link to="/login?tab=register" className="lx-btn lx-btn-accent lx-btn-sm" style={{ textDecoration: 'none' }}>Sign Up Free</Link>
              <Link to="/login" className="lx-btn lx-btn-ghost lx-btn-sm" style={{ textDecoration: 'none' }}>Log In</Link>
            </div>
          </div>
        )}

        {loading && (
          <div className="lx-empty" style={{ minHeight: 300 }}>
            <span className="lx-dots"><span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" /></span>
            <p>Finding specialists…</p>
          </div>
        )}
        {!loading && error && (
          <div className="lx-empty">
            <div style={{ fontSize: 36 }}>⚠️</div>
            <p style={{ color: '#f87171' }}>{error}</p>
            <Link to="/consult" className="lx-btn lx-btn-ghost lx-btn-sm" style={{ textDecoration: 'none', marginTop: 8 }}>← Back to Triage</Link>
          </div>
        )}
        {!loading && !error && ranked.length === 0 && (
          <div className="lx-empty">
            <div style={{ fontSize: 36 }}>🔍</div>
            <h3 style={{ color: 'var(--lx-text)', margin: 0 }}>No specialists available</h3>
            <p>No verified lawyers found for <strong>{domain || 'this domain'}</strong>.</p>
            <Link to="/consult" className="lx-btn lx-btn-ghost lx-btn-sm" style={{ textDecoration: 'none', marginTop: 4 }}>← Try different domain</Link>
          </div>
        )}

        {!loading && !error && ranked.length > 0 && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
              {ranked.map((l) => (
                <LawyerCard
                  key={l.id}
                  lawyer={l}
                  matchScore={scoreFor(l)}
                  problem={problem}
                  domain={domain}
                />
              ))}
            </div>
            <div style={{ marginTop: 36, textAlign: 'center' }}>
              <Link to="/consult" className="lx-btn lx-btn-ghost" style={{ textDecoration: 'none' }}>← Back to Triage</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

