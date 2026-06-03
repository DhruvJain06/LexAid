'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import LawyerCard from '@/components/LawyerCard';
import type { Lawyer } from '@/lib/api';
import { getLawyers } from '@/lib/api';
import { DOMAIN_COLORS } from '@/components/TriageForm';

function LawyerResults() {
  const searchParams = useSearchParams();
  const domain = searchParams.get('domain') || '';
  const [lawyers, setLawyers] = useState<Lawyer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!domain) return;
    setLoading(true);
    setError('');
    getLawyers(domain)
      .then((data) => setLawyers(Array.isArray(data) ? data : []))
      .catch((err: unknown) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [domain]);

  if (loading) {
    return (
      <div className="empty-state" style={{ minHeight: 300 }}>
        <div className="loading-dots">
          <span className="loading-dot" />
          <span className="loading-dot" />
          <span className="loading-dot" />
        </div>
        <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
          Loading specialists…
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⚠️</div>
        <p className="error-message">{error}</p>
        <Link href="/consult" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }}>
          ← Back to Triage
        </Link>
      </div>
    );
  }

  if (lawyers.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">🔍</div>
        <h3>No specialists available</h3>
        <p style={{ color: 'var(--text-muted)', maxWidth: 400 }}>
          No verified lawyers are currently available for{' '}
          <strong>{domain}</strong>. Please try again later.
        </p>
        <Link href="/consult" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }}>
          ← Try different domain
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <span className="badge badge-primary">Lawyer Marketplace</span>
          <span className={`badge ${DOMAIN_COLORS[domain] || 'badge-muted'}`}>
            {domain}
          </span>
        </div>
        <h1 style={{ fontSize: 'clamp(22px, 4vw, 36px)', marginBottom: 8 }}>
          Top{' '}
          <span className="gradient-text">{domain}</span>{' '}
          Specialists
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          {lawyers.length} verified lawyer{lawyers.length !== 1 ? 's' : ''} found
          — sorted by match score
        </p>
      </div>

      {/* Lawyer grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: 24,
        }}
      >
        {lawyers.map((lawyer) => (
          <LawyerCard key={lawyer.id} lawyer={lawyer} />
        ))}
      </div>

      {/* Back link */}
      <div style={{ marginTop: 40, textAlign: 'center' }}>
        <Link href="/consult" className="btn btn-ghost btn-sm">
          ← Back to Triage
        </Link>
      </div>
    </>
  );
}

export default function ResultsPage() {
  return (
    <div className="page-content">
      <Navbar />
      <div className="container" style={{ padding: '48px 24px' }}>
        <Suspense
          fallback={
            <div className="empty-state">
              <div className="loading-dots">
                <span className="loading-dot" />
                <span className="loading-dot" />
                <span className="loading-dot" />
              </div>
            </div>
          }
        >
          <LawyerResults />
        </Suspense>
      </div>
    </div>
  );
}
