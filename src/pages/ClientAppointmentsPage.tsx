import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import { getSession, getClientAppointments, cancelAppointment, subscribeToClientAppointments, expireClientAppointments } from '@/lib/lexaid-api';
import type { Appointment, LawyerProfile } from '@/lib/lexaid-api';

function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function fmtTime(t: string) {
  const [h, m] = t.split(':');
  const hour = Number(h);
  return `${hour % 12 || 12}:${m} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** True only when current time is inside the booked slot window */
function isWithinSlotWindow(appt: Appointment): boolean {
  if (!appt.time_slots) return false;
  const { slot_date, start_time, end_time } = appt.time_slots;
  const now = Date.now();
  return now >= new Date(`${slot_date}T${start_time}`).getTime()
      && now <  new Date(`${slot_date}T${end_time}`).getTime();
}

/** True when the slot window has fully elapsed (end_time is in the past) */
function isSlotExpired(appt: Appointment): boolean {
  if (!appt.time_slots) return false;
  const { slot_date, end_time } = appt.time_slots;
  return Date.now() >= new Date(`${slot_date}T${end_time}`).getTime();
}

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  booked:    { bg: 'rgba(99,102,241,0.15)', color: 'var(--lx-primary)', label: 'Upcoming' },
  active:    { bg: 'rgba(16,185,129,0.15)', color: '#10b981',           label: 'In Progress' },
  completed: { bg: 'rgba(255,255,255,0.06)', color: 'var(--lx-text-muted)', label: 'Completed' },
  cancelled: { bg: 'rgba(255,255,255,0.04)', color: 'var(--lx-text-subtle)', label: 'Cancelled' },
  violated:  { bg: 'rgba(239,68,68,0.12)', color: '#f87171', label: 'Terminated' },
};

export default function ClientAppointmentsPage() {
  const navigate = useNavigate();
  const session = getSession();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [filter, setFilter] = useState<'all' | 'booked' | 'completed' | 'cancelled'>('all');
  // Clock tick so isWithinSlotWindow re-evaluates every 30 s — Join button appears automatically
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!session.token) { navigate('/login?next=/my-appointments'); return; }
    const clientId = session.userId ?? 0;

    // Helper: expire stale appointments then refresh the list so UI is always accurate
    const runExpireAndRefresh = async () => {
      await expireClientAppointments(clientId).catch(() => {});
      const fresh = await getClientAppointments(clientId).catch(() => null);
      if (fresh) setAppointments(fresh);
    };

    getClientAppointments(clientId)
      .then(setAppointments)
      .finally(() => setLoading(false));

    // Expire stale appointments immediately on page load
    expireClientAppointments(clientId)
      .then((count) => {
        if (count > 0) {
          // Some were just expired — refresh list to show updated statuses
          getClientAppointments(clientId).then(setAppointments).catch(() => {});
        }
      })
      .catch(() => {});

    // Real-time: reflect status changes (booked→active→completed) pushed from lawyer / server
    const unsubAppts = subscribeToClientAppointments(clientId, (updated) => {
      setAppointments((prev) =>
        prev.map((a) => (a.id === updated.id ? { ...a, ...updated } : a)),
      );
    });

    // Tick every 1 s so the slot-window check re-evaluates and Join button appears the instant the slot opens
    const ticker = setInterval(() => setTick((n) => n + 1), 1_000);

    // Re-run expiry every 60 s so appointments auto-complete even if page stays open past slot end
    const expiryTimer = setInterval(runExpireAndRefresh, 60_000);

    return () => {
      unsubAppts();
      clearInterval(ticker);
      clearInterval(expiryTimer);
    };
  }, []);

  const handleCancel = async (appt: Appointment) => {
    if (!confirm('Cancel this appointment? This cannot be undone.')) return;
    setCancelling(appt.id);
    try {
      await cancelAppointment(appt.id, 'Cancelled by client');
      setAppointments((prev) => prev.map((a) => a.id === appt.id ? { ...a, status: 'cancelled' } : a));
      showToast('Appointment cancelled.');
    } catch (e) {
      showToast('Failed to cancel: ' + (e as Error).message);
    } finally {
      setCancelling(null);
    }
  };

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  const filtered = filter === 'all' ? appointments : appointments.filter((a) => {
    if (filter === 'booked') return a.status === 'booked' || a.status === 'active';
    return a.status === filter;
  });

  const upcoming = appointments.filter((a) => a.status === 'booked' || a.status === 'active').length;

  // Deduplicate lawyers from completed/violated consultations for the "Previous Lawyers" section
  const previousLawyersMap = new Map<number, LawyerProfile>();
  appointments
    .filter((a) => (a.status === 'completed' || a.status === 'violated') && a.lawyer_profiles)
    .forEach((a) => {
      const lp = a.lawyer_profiles!;
      if (!previousLawyersMap.has(lp.id)) previousLawyersMap.set(lp.id, lp);
    });
  const previousLawyers = Array.from(previousLawyersMap.values());

  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '36px 20px 80px' }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--lx-text)', margin: 0 }}>📋 My Appointments</h1>
          <p style={{ color: 'var(--lx-text-muted)', marginTop: 6, fontSize: 14 }}>
            {upcoming > 0 ? `${upcoming} upcoming appointment${upcoming > 1 ? 's' : ''}` : 'No upcoming appointments'}
          </p>
        </div>

        {/* ── Previous Lawyers ── */}
        {!loading && previousLawyers.length > 0 && (
          <div style={{ marginBottom: 32 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--lx-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 12 }}>
              👩‍⚖️ Your Previous Lawyers
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {previousLawyers.map((lp) => (
                <div key={lp.id} className="lx-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  {/* Avatar */}
                  <div style={{
                    width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
                    background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.35)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
                  }}>
                    👩‍⚖️
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--lx-text)' }}>{lp.full_name}</div>
                    <div style={{ fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 2 }}>
                      {lp.specialization}
                      {lp.experience_years ? ` · ${lp.experience_years}y exp` : ''}
                      {lp.fee_per_hour ? ` · ₹${lp.fee_per_hour}/hr` : ''}
                    </div>
                    {lp.languages?.length > 0 && (
                      <div style={{ fontSize: 12, color: 'var(--lx-text-subtle)', marginTop: 2 }}>
                        🗣 {lp.languages.slice(0, 3).join(', ')}
                      </div>
                    )}
                  </div>
                  <button
                    className="lx-btn lx-btn-primary"
                    onClick={() => navigate(`/book/${lp.id}`)}
                    style={{ flexShrink: 0, fontSize: 13 }}
                  >
                    📅 Consult Again
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid var(--lx-border)', paddingBottom: 0 }}>
          {([
            ['all', 'All'],
            ['booked', `Upcoming (${upcoming})`],
            ['completed', 'Completed'],
            ['cancelled', 'Cancelled'],
          ] as [typeof filter, string][]).map(([f, label]) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '10px 18px', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 14, fontWeight: filter === f ? 700 : 400,
                color: filter === f ? 'var(--lx-primary)' : 'var(--lx-text-muted)',
                borderBottom: filter === f ? '2px solid var(--lx-primary)' : '2px solid transparent',
                marginBottom: -1, transition: 'color 0.15s',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="lx-empty"><span className="lx-dots"><span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" /></span><p>Loading…</p></div>
        ) : filtered.length === 0 ? (
          <div className="lx-empty">
            <div style={{ fontSize: 36 }}>📅</div>
            <p>No appointments found. <a href="/consult" style={{ color: 'var(--lx-primary)' }}>Find a lawyer →</a></p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {filtered.map((appt) => {
              const expired = isSlotExpired(appt);
              // Treat locally as completed when slot has ended, even if DB hasn't updated yet
              const effectiveStatus = (expired && (appt.status === 'booked' || appt.status === 'active'))
                ? 'completed'
                : appt.status;
              const style = STATUS_STYLES[effectiveStatus] ?? STATUS_STYLES.cancelled;
              const withinWindow = isWithinSlotWindow(appt);
              // Allow joining only if within active slot window and not yet expired
              const canJoin = !expired && ((appt.status === 'booked' && withinWindow) || appt.status === 'active');
              const canCancel = appt.status === 'booked' && !withinWindow && !expired;
              const isDone = effectiveStatus === 'completed' || appt.status === 'violated';
              return (
                <div key={appt.id} className="lx-card" style={{ padding: '20px 24px' }}>
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--lx-text)' }}>
                        {appt.domain || 'Legal Consultation'}
                      </div>
                      {appt.lawyer_profiles && (
                        <div style={{ fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 4 }}>
                          👩‍⚖️ {appt.lawyer_profiles.full_name} · {appt.lawyer_profiles.specialization}
                        </div>
                      )}
                    </div>
                    <span style={{
                      padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700,
                      background: style.bg, color: style.color,
                    }}>
                      {style.label}
                    </span>
                  </div>

                  {/* Slot info */}
                  {appt.time_slots && (
                    <div style={{ display: 'flex', gap: 20, fontSize: 13, color: 'var(--lx-text-muted)', marginBottom: 10, flexWrap: 'wrap' }}>
                      <span>📅 {fmtDate(appt.time_slots.slot_date)}</span>
                      <span>🕐 {fmtTime(appt.time_slots.start_time)} – {fmtTime(appt.time_slots.end_time)}</span>
                    </div>
                  )}

                  {/* Room opens countdown (before window) */}
                  {appt.status === 'booked' && !withinWindow && appt.time_slots && (() => {
                    const start = new Date(`${appt.time_slots.slot_date}T${appt.time_slots.start_time}`).getTime();
                    const msLeft = start - Date.now();
                    if (msLeft <= 0) return null;
                    const totalSec = Math.floor(msLeft / 1000);
                    const h = Math.floor(totalSec / 3600);
                    const m = Math.floor((totalSec % 3600) / 60);
                    const s = totalSec % 60;
                    const countdown = h > 0
                      ? `${h}h ${m}m`
                      : m > 0
                        ? `${m}m ${String(s).padStart(2, '0')}s`
                        : `${s}s`;
                    return (
                      <div style={{
                        fontSize: 12, marginBottom: 10, padding: '7px 12px', borderRadius: 8,
                        background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)',
                        color: 'var(--lx-text-muted)', display: 'flex', alignItems: 'center', gap: 6,
                      }}>
                        <span style={{ fontSize: 14 }}>🔒</span>
                        <span>
                          Room opens at <strong style={{ color: 'var(--lx-text)' }}>{fmtTime(appt.time_slots.start_time)}</strong>
                          {' — '}
                          <span style={{ color: 'var(--lx-primary)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                            opens in {countdown}
                          </span>
                        </span>
                      </div>
                    );
                  })()}

                  {/* Problem */}
                  {appt.problem_description && (
                    <div style={{ fontSize: 13, color: 'var(--lx-text-subtle)', lineHeight: 1.5, marginBottom: 12, maxWidth: 560 }}>
                      {appt.problem_description.slice(0, 140)}{appt.problem_description.length > 140 ? '…' : ''}
                    </div>
                  )}

                  {/* Violation warning */}
                  {appt.status === 'violated' && appt.violation_reason && (
                    <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', fontSize: 13, color: '#f87171' }}>
                      ⚠️ Terminated: {appt.violation_reason}
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center' }}>
                    {canCancel && (
                      <button
                        className="lx-btn lx-btn-ghost"
                        onClick={() => handleCancel(appt)}
                        disabled={cancelling === appt.id}
                        style={{ fontSize: 13 }}
                      >
                        {cancelling === appt.id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                    {/* Consult Again — shown on completed/terminated cards with a known lawyer */}
                    {isDone && appt.lawyer_profiles && (
                      <button
                        className="lx-btn lx-btn-ghost"
                        onClick={() => navigate(`/book/${appt.lawyer_profiles!.id}`)}
                        style={{ fontSize: 13 }}
                      >
                        📅 Consult Again
                      </button>
                    )}

                    {/* ── Join Room button — always visible for booked/active ── */}
                    {(appt.status === 'booked' || appt.status === 'active') && (() => {
                      if (canJoin) {
                        return (
                          <button
                            className="lx-btn lx-btn-primary"
                            onClick={() => navigate(`/room/${appt.room_id}`)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 7,
                              background: 'linear-gradient(135deg,#10b981,#059669)',
                              boxShadow: '0 0 14px rgba(16,185,129,0.45)',
                              border: '1px solid rgba(16,185,129,0.6)',
                              fontWeight: 700,
                            }}
                          >
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff', flexShrink: 0, animation: 'lx-pulse 1.5s infinite' }} />
                            Join Room
                          </button>
                        );
                      }
                      // Before window: show disabled button with live countdown
                      if (appt.time_slots) {
                        const start = new Date(`${appt.time_slots.slot_date}T${appt.time_slots.start_time}`).getTime();
                        const msLeft = start - Date.now();
                        if (msLeft > 0) {
                          const totalSec = Math.floor(msLeft / 1000);
                          const h = Math.floor(totalSec / 3600);
                          const m = Math.floor((totalSec % 3600) / 60);
                          const s = totalSec % 60;
                          const countdown = h > 0
                            ? `${h}h ${m}m`
                            : m > 0
                              ? `${m}m ${String(s).padStart(2,'0')}s`
                              : `${s}s`;
                          return (
                            <button
                              className="lx-btn"
                              disabled
                              title={`Room opens at ${fmtTime(appt.time_slots.start_time)}`}
                              style={{
                                display: 'flex', alignItems: 'center', gap: 7,
                                opacity: 0.6, cursor: 'not-allowed',
                                background: 'rgba(99,102,241,0.12)',
                                border: '1px solid rgba(99,102,241,0.3)',
                                color: 'var(--lx-primary)', fontWeight: 600,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              🔒 Join Room &nbsp;·&nbsp; {countdown}
                            </button>
                          );
                        }
                      }
                      return null;
                    })()}

                    {isDone && (
                      <button
                        className="lx-btn lx-btn-ghost"
                        onClick={() => navigate(`/room/${appt.room_id}`)}
                        style={{ fontSize: 13 }}
                      >
                        View Transcript →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', top: 80, right: 20, background: 'var(--lx-surface)', border: '1px solid var(--lx-border)', borderRadius: 10, padding: '12px 20px', fontSize: 14, color: 'var(--lx-text)', boxShadow: '0 4px 20px rgba(0,0,0,0.3)', zIndex: 200 }}>
          {toast}
        </div>
      )}
    </div>
  );
}
