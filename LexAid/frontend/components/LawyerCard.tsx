'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Lawyer } from '@/lib/api';
import { bookConsultation } from '@/lib/api';

interface LawyerCardProps {
  lawyer: Lawyer;
}

function MatchScoreRing({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div className="match-score-ring">
      <svg width="64" height="64" viewBox="0 0 64 64">
        {/* Track */}
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="5"
        />
        {/* Fill */}
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="score-text" style={{ color }}>
        {pct}%
      </div>
    </div>
  );
}

function getDomainBadgeClass(specialization: string): string {
  const s = specialization.toLowerCase();
  if (s.includes('criminal')) return 'badge badge-criminal';
  if (s.includes('property')) return 'badge badge-property';
  if (s.includes('family')) return 'badge badge-family';
  if (s.includes('consumer')) return 'badge badge-consumer';
  if (s.includes('rti')) return 'badge badge-rti';
  return 'badge badge-muted';
}

export default function LawyerCard({ lawyer }: LawyerCardProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleBook = async () => {
    setLoading(true);
    setError('');
    try {
      const booking = await bookConsultation(lawyer.id);
      router.push(`/consult/room/${booking.room_id}`);
    } catch (err: unknown) {
      setError((err as Error).message || 'Booking failed');
      setLoading(false);
    }
  };

  return (
    <div className="glass-card lawyer-card">
      {/* Header row */}
      <div className="lawyer-card-header">
        <div>
          <div className="lawyer-name">{lawyer.name}</div>
          <div className="lawyer-meta" style={{ marginTop: 6 }}>
            <span className={getDomainBadgeClass(lawyer.specialization)}>
              {lawyer.specialization}
            </span>
            {lawyer.is_verified && (
              <span className="badge badge-success">✓ Verified</span>
            )}
          </div>
        </div>
        <MatchScoreRing score={lawyer.urgency_queue_score} />
      </div>

      {/* Meta info */}
      <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-muted)' }}>
        <span>⚖️ {lawyer.experience_years} yrs exp.</span>
        <span>🆔 {lawyer.bar_council_id}</span>
      </div>

      {/* Bio */}
      <p className="lawyer-bio">{lawyer.bio}</p>

      {/* Footer */}
      <div className="lawyer-footer">
        <span style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
          Match Score: {Math.round(lawyer.urgency_queue_score * 100)}%
        </span>
        <button
          className="btn btn-primary btn-sm"
          onClick={handleBook}
          disabled={loading}
        >
          {loading ? 'Booking…' : 'Book Consultation'}
        </button>
      </div>

      {error && <p className="error-message">{error}</p>}
    </div>
  );
}
