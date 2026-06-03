'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import TriageForm, { DOMAIN_COLORS } from '@/components/TriageForm';
import type { TriageResult } from '@/lib/api';

export default function ConsultPage() {
  const router = useRouter();
  const [result, setResult] = useState<TriageResult | null>(null);

  const handleResult = (r: TriageResult) => {
    setResult(r);
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const handleFindLawyers = () => {
    if (result) {
      router.push(`/consult/results?domain=${encodeURIComponent(result.domain)}`);
    }
  };

  const confidencePct = result ? Math.round(result.confidence * 100) : 0;

  return (
    <div className="page-content">
      <Navbar />

      <div className="container" style={{ maxWidth: 720, padding: '48px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <span className="badge badge-primary">AI Triage</span>
          </div>
          <h1 style={{ fontSize: 'clamp(24px, 4vw, 36px)', marginBottom: 12 }}>
            Describe Your{' '}
            <span className="gradient-text">Legal Problem</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 15, lineHeight: 1.6 }}>
            Our AI will classify your situation into the right legal domain and
            recommend specialised lawyers. Be as detailed as possible for the
            most accurate analysis.
          </p>
        </div>

        {/* Triage form card */}
        <div className="glass-card" style={{ padding: '28px 24px', marginBottom: 24 }}>
          <TriageForm onResult={handleResult} />
        </div>

        {/* Result */}
        {result && (
          <div className="glass-card triage-result" style={{ padding: '28px 24px' }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 20 }}>
              🔍 Triage Analysis Complete
            </h2>

            {/* Domain */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>
                Detected Domain:
              </span>
              <span className={`badge ${DOMAIN_COLORS[result.domain] || 'badge-muted'}`}
                style={{ fontSize: 14, padding: '5px 14px' }}>
                {result.domain}
              </span>
            </div>

            {/* Confidence */}
            <div style={{ marginBottom: 20 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 8,
                }}
              >
                <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
                  AI Confidence
                </span>
                <span
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    color:
                      confidencePct >= 80
                        ? 'var(--success)'
                        : confidencePct >= 60
                        ? 'var(--accent)'
                        : 'var(--danger)',
                  }}
                >
                  {confidencePct}%
                </span>
              </div>
              <div className="confidence-bar-bg">
                <div
                  className="confidence-bar-fill"
                  style={{ width: `${confidencePct}%` }}
                />
              </div>
            </div>

            {/* Summary */}
            <div
              style={{
                padding: '14px 16px',
                background: 'var(--bg-elevated)',
                borderRadius: 'var(--radius-md)',
                border: 'var(--border-glass)',
                marginBottom: 24,
              }}
            >
              <p
                style={{
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  lineHeight: 1.7,
                  marginBottom: 0,
                }}
              >
                <strong style={{ color: 'var(--text-secondary)' }}>AI Summary: </strong>
                {result.summary}
              </p>
            </div>

            {/* CTA */}
            <button className="btn btn-accent" style={{ width: '100%' }} onClick={handleFindLawyers}>
              👩‍⚖️ Find {result.domain} Specialists →
            </button>
          </div>
        )}

        {/* Disclaimer */}
        <p
          style={{
            fontSize: 12,
            color: 'var(--text-subtle)',
            textAlign: 'center',
            marginTop: 24,
            lineHeight: 1.6,
          }}
        >
          ⚠️ This AI analysis is for informational purposes only. Consult a
          qualified advocate for legal advice specific to your situation.
        </p>
      </div>
    </div>
  );
}
