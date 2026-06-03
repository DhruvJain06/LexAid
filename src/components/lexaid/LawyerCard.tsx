import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { LawyerProfile, TimeSlot } from '@/lib/lexaid-api';
import { getAvailableSlots, getSession } from '@/lib/lexaid-api';

function domainBadge(spec: string) {
  const s = spec.toLowerCase();
  if (s.includes('criminal')) return 'lx-badge lx-badge-criminal';
  if (s.includes('property')) return 'lx-badge lx-badge-property';
  if (s.includes('family'))   return 'lx-badge lx-badge-family';
  if (s.includes('consumer')) return 'lx-badge lx-badge-consumer';
  if (s.includes('rti'))      return 'lx-badge lx-badge-rti';
  return 'lx-badge lx-badge-muted';
}

function fmtSlot(slot: TimeSlot) {
  const d = new Date(slot.slot_date + 'T00:00:00');
  const dateStr = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const [h, m] = slot.start_time.split(':');
  const hour = Number(h);
  const timeStr = `${hour % 12 || 12}:${m} ${hour < 12 ? 'AM' : 'PM'}`;
  return `${dateStr} · ${timeStr}`;
}

export default function LawyerCard({
  lawyer,
  matchScore,
  problem,
  domain,
}: {
  lawyer: LawyerProfile;
  matchScore?: number;
  problem?: string;
  domain?: string;
}) {
  const navigate = useNavigate();
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slotsLoaded, setSlotsLoaded] = useState(false);

  useEffect(() => {
    if (lawyer.id > 0) {
      getAvailableSlots(lawyer.id)
        .then((s) => setSlots(s.slice(0, 3)))
        .finally(() => setSlotsLoaded(true));
    } else {
      setSlotsLoaded(true);
    }
  }, [lawyer.id]);

  const handleBook = () => {
    const session = getSession();
    // getSession() always returns an object — check .token for actual login state
    if (!session.token) {
      navigate(`/login?next=/book/${lawyer.id}`);
      return;
    }
    if (problem) sessionStorage.setItem('lx_problem', problem);
    if (domain)  sessionStorage.setItem('lx_domain', domain);
    navigate(`/book/${lawyer.id}`);
  };

  const score = matchScore ?? 0;
  const pct = Math.round(score * 100);
  const ringColor = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444';
  const radius = 22;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="lx-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
              background: 'var(--lx-primary)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: 18, fontWeight: 800, color: '#fff',
            }}>
              {lawyer.full_name.charAt(0)}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--lx-text)' }}>{lawyer.full_name}</div>
              <div style={{ fontSize: 12, color: 'var(--lx-text-subtle)', marginTop: 2 }}>
                {lawyer.bar_council_state} Bar · {lawyer.experience_years}y exp
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <span className={domainBadge(lawyer.specialization)}>{lawyer.specialization}</span>
            {lawyer.is_verified && <span className="lx-badge lx-badge-success">✓ Verified</span>}
            {lawyer.secondary_specs.slice(0, 1).map((s) => (
              <span key={s} className="lx-badge lx-badge-muted">{s}</span>
            ))}
          </div>
        </div>

        {/* Match ring */}
        {matchScore !== undefined && (
          <div style={{ position: 'relative', width: 52, height: 52, flexShrink: 0 }}>
            <svg width="52" height="52" viewBox="0 0 52 52">
              <circle cx="26" cy="26" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
              <circle
                cx="26" cy="26" r={radius} fill="none"
                stroke={ringColor} strokeWidth="4"
                strokeDasharray={circ} strokeDashoffset={offset}
                strokeLinecap="round" transform="rotate(-90 26 26)"
                style={{ transition: 'stroke-dashoffset 0.8s ease' }}
              />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, color: ringColor }}>
              {pct}%
            </div>
          </div>
        )}
      </div>

      {/* Bio */}
      <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.6, margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {lawyer.bio || `${lawyer.experience_years} years of experience in ${lawyer.specialization}. Practices at ${lawyer.court_practice.join(', ')}.`}
      </p>

      {/* Fee & languages */}
      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--lx-text-muted)', flexWrap: 'wrap' }}>
        <span>💰 ₹{lawyer.fee_per_hour}/hr</span>
        <span>🌐 {lawyer.languages.slice(0, 2).join(', ')}</span>
        {lawyer.court_practice[0] && <span>🏛️ {lawyer.court_practice[0]}</span>}
      </div>

      {/* Next available slots */}
      <div>
        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--lx-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
          Available Slots
        </div>
        {!slotsLoaded ? (
          <div style={{ fontSize: 12, color: 'var(--lx-text-subtle)' }}>Loading…</div>
        ) : slots.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--lx-text-subtle)' }}>No slots available yet</div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {slots.map((s) => (
              <span key={s.id} style={{
                fontSize: 11, padding: '4px 10px', borderRadius: 20,
                background: 'rgba(99,102,241,0.12)', color: 'var(--lx-primary)',
                border: '1px solid rgba(99,102,241,0.25)', fontWeight: 600,
              }}>
                📅 {fmtSlot(s)}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* CTA */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
        <div style={{ fontSize: 12, color: 'var(--lx-text-subtle)' }}>
          {!slotsLoaded
            ? 'Checking availability…'
            : slots.length > 0
              ? `${slots.length} slot${slots.length > 1 ? 's' : ''} open`
              : 'Contact to arrange'}
        </div>
        <button
          className="lx-btn lx-btn-primary lx-btn-sm"
          onClick={handleBook}
        >
          Book Appointment →
        </button>
      </div>
    </div>
  );
}


function MatchScoreRing({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const radius = 24;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ;
  const color = pct >= 80 ? '#10b981' : pct >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div className="lx-score-ring">
      <svg width="64" height="64" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
        <circle
          cx="32" cy="32" r={radius} fill="none"
          stroke={color} strokeWidth="5"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="lx-score-label" style={{ color }}>{pct}%</div>
    </div>
  );
}


