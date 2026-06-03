import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import {
  getSession, getLawyerProfileById, getAvailableSlots,
  bookAppointment, subscribeToAvailableSlots,
} from '@/lib/lexaid-api';
import type { LawyerProfile, TimeSlot } from '@/lib/lexaid-api';

function groupByDate(slots: TimeSlot[]) {
  const map: Record<string, TimeSlot[]> = {};
  for (const s of slots) {
    (map[s.slot_date] ??= []).push(s);
  }
  return map;
}

function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}

function fmtTime(t: string) {
  const [h, m] = t.split(':');
  const hour = Number(h);
  return `${hour % 12 || 12}:${m} ${hour < 12 ? 'AM' : 'PM'}`;
}

export default function BookingPage() {
  const { lawyerId } = useParams<{ lawyerId: string }>();
  const navigate = useNavigate();
  const session = getSession();

  const [lawyer, setLawyer] = useState<LawyerProfile | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [problem, setProblem] = useState(() => sessionStorage.getItem('lx_problem') ?? '');
  const [domain, setDomain] = useState(() => sessionStorage.getItem('lx_domain') ?? '');
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session.token) { navigate(`/login?next=/book/${lawyerId}`); return; }
    if (!lawyerId) return;
    const id = Number(lawyerId);
    Promise.all([getLawyerProfileById(id), getAvailableSlots(id)])
      .then(([lp, sl]) => { setLawyer(lp); setSlots(sl); })
      .finally(() => setLoading(false));

    // Real-time: reflect lawyer's slot additions / removals instantly
    const unsub = subscribeToAvailableSlots(
      id,
      // New slot added by lawyer → append (keep sorted by date then time)
      (slot) => {
        setSlots((prev) => {
          if (prev.some((s) => s.id === slot.id)) return prev;
          return [...prev, slot].sort((a, b) =>
            a.slot_date !== b.slot_date
              ? a.slot_date.localeCompare(b.slot_date)
              : a.start_time.localeCompare(b.start_time),
          );
        });
      },
      // Slot booked by someone else or deleted → remove from picker
      (slotId) => {
        setSlots((prev) => prev.filter((s) => s.id !== slotId));
        setSelectedSlot((prev) => (prev?.id === slotId ? null : prev));
      },
    );
    return unsub;
  }, [lawyerId]);

  const grouped = groupByDate(slots);

  const handleBook = async () => {
    if (!session.token) { navigate('/login'); return; }
    if (!selectedSlot) { setError('Please select a time slot.'); return; }
    if (!problem.trim()) { setError('Please describe your legal problem.'); return; }
    setBooking(true); setError('');
    try {
      const appt = await bookAppointment(
        session.userId ?? 0, Number(lawyerId), selectedSlot.id, problem.trim(), domain || 'General',
      );
      sessionStorage.removeItem('lx_problem');
      sessionStorage.removeItem('lx_domain');
      // Redirect to payment checkout before entering room
      navigate(`/payment/checkout?appointment_id=${appt.id}&room_id=${appt.room_id}&amount=${lawyer?.fee_per_hour ?? 999}&lawyer=${encodeURIComponent(lawyer?.full_name ?? 'Lawyer')}`);
    } catch (e) {
      setError((e as Error).message);
      setBooking(false);
    }
  };

  if (loading) return (
    <div className="lx-page">
      <LexAidNavbar />
      <div className="lx-empty"><div style={{ fontSize: 32 }}>⏳</div><p>Loading…</p></div>
    </div>
  );

  if (!lawyer) return (
    <div className="lx-page">
      <LexAidNavbar />
      <div className="lx-empty"><div style={{ fontSize: 32 }}>❌</div><p>Lawyer not found.</p></div>
    </div>
  );

  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div style={{ maxWidth: 780, margin: '0 auto', padding: '36px 20px 80px' }}>
        <button className="lx-btn lx-btn-ghost" onClick={() => navigate(-1)} style={{ marginBottom: 20, fontSize: 13 }}>
          ← Back to results
        </button>

        {/* Lawyer summary */}
        <div className="lx-card" style={{ padding: 24, marginBottom: 28, display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%', flexShrink: 0,
            background: 'var(--lx-primary)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 26, fontWeight: 800, color: '#fff',
          }}>
            {lawyer.full_name.charAt(0)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--lx-text)' }}>{lawyer.full_name}</div>
            <div style={{ color: 'var(--lx-text-muted)', fontSize: 14, marginTop: 4 }}>
              {lawyer.specialization} · {lawyer.experience_years}y exp · ₹{lawyer.fee_per_hour}/hr
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {lawyer.court_practice.slice(0, 3).map((c) => (
                <span key={c} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: 'rgba(99,102,241,0.12)', color: 'var(--lx-primary)', fontWeight: 600 }}>{c}</span>
              ))}
              {lawyer.languages.slice(0, 2).map((l) => (
                <span key={l} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: 'rgba(255,255,255,0.06)', color: 'var(--lx-text-subtle)', fontWeight: 600 }}>🌐 {l}</span>
              ))}
            </div>
          </div>
          {lawyer.is_verified && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#10b981', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
              ✓ Verified
            </div>
          )}
        </div>

        {/* Problem description */}
        <div className="lx-card" style={{ padding: 24, marginBottom: 28 }}>
          <h2 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700, color: 'var(--lx-text)' }}>📝 Describe Your Legal Problem</h2>
          <textarea
            style={{
              width: '100%', padding: '12px 14px', borderRadius: 10,
              border: '1px solid var(--lx-border)', background: 'var(--lx-surface)',
              color: 'var(--lx-text)', fontSize: 14, resize: 'vertical', minHeight: 100,
              outline: 'none', lineHeight: 1.6, boxSizing: 'border-box',
            }}
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="Explain the issue you need legal help with. The more detail you provide, the better your lawyer can prepare…"
          />
          <div style={{ marginTop: 12 }}>
            <label style={{ fontSize: 13, color: 'var(--lx-text-muted)', fontWeight: 600, display: 'block', marginBottom: 6 }}>Legal Domain</label>
            <input
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 10,
                border: '1px solid var(--lx-border)', background: 'var(--lx-surface)',
                color: 'var(--lx-text)', fontSize: 14, outline: 'none', boxSizing: 'border-box',
              }}
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="e.g. Property Dispute, Divorce, Consumer Complaint…"
            />
          </div>
        </div>

        {/* Slot picker */}
        <div className="lx-card" style={{ padding: 24, marginBottom: 28 }}>
          <h2 style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 700, color: 'var(--lx-text)' }}>🕐 Select a Time Slot</h2>

          {slots.length === 0 ? (
            <div className="lx-empty" style={{ minHeight: 120 }}>
              <p>This lawyer has no available slots right now.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {Object.entries(grouped).map(([date, daySlots]) => (
                <div key={date}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--lx-text-muted)', marginBottom: 10 }}>
                    {fmtDate(date)}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {daySlots.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => setSelectedSlot(s)}
                        style={{
                          padding: '10px 18px', borderRadius: 10, fontSize: 14, cursor: 'pointer',
                          border: `1px solid ${selectedSlot?.id === s.id ? 'var(--lx-primary)' : 'var(--lx-border)'}`,
                          background: selectedSlot?.id === s.id ? 'rgba(99,102,241,0.2)' : 'transparent',
                          color: selectedSlot?.id === s.id ? 'var(--lx-primary)' : 'var(--lx-text)',
                          fontWeight: selectedSlot?.id === s.id ? 700 : 400,
                          transition: 'all 0.15s',
                        }}
                      >
                        {fmtTime(s.start_time)} – {fmtTime(s.end_time)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Confirm */}
        {selectedSlot && (
          <div className="lx-card" style={{ padding: 20, marginBottom: 24, background: 'rgba(99,102,241,0.08)', border: '1px solid var(--lx-primary)' }}>
            <div style={{ fontSize: 14, color: 'var(--lx-text)', fontWeight: 600 }}>
              📋 Booking Summary
            </div>
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, color: 'var(--lx-text-muted)' }}>
              <div>Lawyer: <strong style={{ color: 'var(--lx-text)' }}>{lawyer.full_name}</strong></div>
              <div>Date: <strong style={{ color: 'var(--lx-text)' }}>{fmtDate(selectedSlot.slot_date)}</strong></div>
              <div>Time: <strong style={{ color: 'var(--lx-text)' }}>{fmtTime(selectedSlot.start_time)} – {fmtTime(selectedSlot.end_time)}</strong></div>
              <div>Fee: <strong style={{ color: 'var(--lx-text)' }}>₹{lawyer.fee_per_hour}</strong></div>
            </div>
          </div>
        )}

        {error && (
          <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.12)', color: '#f87171', fontSize: 13, marginBottom: 16 }}>
            ⚠️ {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button className="lx-btn lx-btn-ghost" onClick={() => navigate(-1)}>Cancel</button>
          <button
            className="lx-btn lx-btn-primary"
            onClick={handleBook}
            disabled={booking || !selectedSlot || !problem.trim()}
            style={{ minWidth: 180 }}
          >
            {booking ? 'Confirming…' : '✓ Confirm Appointment'}
          </button>
        </div>

        {/* Guardian notice */}
        <div style={{ marginTop: 32, padding: 16, borderRadius: 12, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.6 }}>
          🛡️ <strong style={{ color: 'var(--lx-text)' }}>LexAid Guardian</strong> — All consultations are monitored by our AI Guardian in real time to ensure all communication stays on platform. Any attempt to exchange personal contact details will immediately terminate the session.
        </div>
      </div>
    </div>
  );
}
