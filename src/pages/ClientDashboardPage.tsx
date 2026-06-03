import { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import {
  getSession,
  getClientAppointments,
  cancelAppointment,
  subscribeToClientAppointments,
  expireClientAppointments,
} from '@/lib/lexaid-api';
import type { Appointment } from '@/lib/lexaid-api';

// ── helpers ───────────────────────────────────────────────────────

function localDateStr(d: Date = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
}
function fmtTime(t: string) {
  const [h, m] = t.split(':');
  const hour = Number(h);
  return `${hour % 12 || 12}:${m} ${hour < 12 ? 'AM' : 'PM'}`;
}

function isWithinSlotWindow(appt: Appointment): boolean {
  if (!appt.time_slots) return false;
  const { slot_date, start_time, end_time } = appt.time_slots;
  const now = Date.now();
  return (
    now >= new Date(`${slot_date}T${start_time}`).getTime() &&
    now <  new Date(`${slot_date}T${end_time}`).getTime()
  );
}

/** True when the slot window has fully elapsed — hide Join button and show Completed. */
function isSlotExpired(appt: Appointment): boolean {
  if (!appt.time_slots) return false;
  const { slot_date, end_time } = appt.time_slots;
  return Date.now() >= new Date(`${slot_date}T${end_time}`).getTime();
}

/** Returns ms until the slot starts (negative if already started). */
function msUntilStart(appt: Appointment): number {
  if (!appt.time_slots) return Infinity;
  return new Date(`${appt.time_slots.slot_date}T${appt.time_slots.start_time}`).getTime() - Date.now();
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return 'now';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const min = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  if (h > 0) return `${h}h ${min}m`;
  if (min > 0) return `${min}m ${sec}s`;
  return `${sec}s`;
}

// ── component ─────────────────────────────────────────────────────

export default function ClientDashboardPage() {
  const navigate = useNavigate();
  const session = getSession();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  // Clock tick so slot-window checks re-evaluate every second
  const [, setTick] = useState(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  useEffect(() => {
    if (!session.token) { navigate('/login?next=/client/dashboard'); return; }
    const clientId = session.userId ?? 0;

    // Helper: expire stale appointments then refresh list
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
          getClientAppointments(clientId).then(setAppointments).catch(() => {});
        }
      })
      .catch(() => {});

    // Real-time status updates (booked → active → completed)
    const unsubAppts = subscribeToClientAppointments(clientId, (updated) => {
      setAppointments((prev) =>
        prev.map((a) => (a.id === updated.id ? { ...a, ...updated } : a)),
      );
    });

    // Tick every second so countdowns and slot-window checks stay live
    tickRef.current = setInterval(() => setTick((n) => n + 1), 1000);

    // Re-run expiry every 60 s so appointments auto-complete while page stays open
    const expiryTimer = setInterval(runExpireAndRefresh, 60_000);

    return () => {
      unsubAppts();
      if (tickRef.current) clearInterval(tickRef.current);
      clearInterval(expiryTimer);
    };
  }, []);

  const handleCancel = async (appt: Appointment) => {
    if (!confirm('Cancel this appointment? This cannot be undone.')) return;
    setCancelling(appt.id);
    try {
      await cancelAppointment(appt.id, 'Cancelled by client');
      setAppointments((prev) =>
        prev.map((a) => (a.id === appt.id ? { ...a, status: 'cancelled' } : a)),
      );
      showToast('Appointment cancelled.');
    } catch (e) {
      showToast('Failed to cancel: ' + (e as Error).message);
    } finally {
      setCancelling(null);
    }
  };

  // ── derived state ──────────────────────────────────────────────
  const today = localDateStr();

  // Active: currently inside slot window OR status is 'active' — AND slot has not yet expired
  const activeAppt = appointments.find(
    (a) =>
      !isSlotExpired(a) &&
      (a.status === 'booked' || a.status === 'active') &&
      (a.status === 'active' || isWithinSlotWindow(a)),
  ) ?? null;

  // Upcoming: booked, slot hasn't started yet, not the active one
  const upcoming = appointments
    .filter(
      (a) =>
        (a.status === 'booked') &&
        a.id !== activeAppt?.id &&
        a.time_slots &&
        (a.time_slots.slot_date > today ||
          (a.time_slots.slot_date === today &&
            new Date(`${a.time_slots.slot_date}T${a.time_slots.start_time}`).getTime() > Date.now())),
    )
    .sort((a, b) => {
      const tA = a.time_slots ? new Date(`${a.time_slots.slot_date}T${a.time_slots.start_time}`).getTime() : 0;
      const tB = b.time_slots ? new Date(`${b.time_slots.slot_date}T${b.time_slots.start_time}`).getTime() : 0;
      return tA - tB;
    });

  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  // ── render ─────────────────────────────────────────────────────
  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '36px 20px 80px' }}>

        {/* ── Header ── */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--lx-text)', margin: 0 }}>
            👤 My Dashboard
          </h1>
          <p style={{ color: 'var(--lx-text-muted)', marginTop: 6, fontSize: 14 }}>
            Manage your consultations and legal appointments.
          </p>
        </div>

        {/* ── Stat Row ── */}
        <div style={{ display: 'flex', gap: 14, marginBottom: 32, flexWrap: 'wrap' }}>
          {[
            { label: 'Upcoming', value: upcoming.length + (activeAppt ? 1 : 0), icon: '📅', color: 'rgba(99,102,241,0.15)' },
            { label: 'Active Now', value: activeAppt ? 1 : 0, icon: '🟢', color: 'rgba(16,185,129,0.12)' },
            { label: 'Completed', value: completedCount, icon: '✅', color: 'rgba(255,255,255,0.05)' },
          ].map(({ label, value, icon, color }) => (
            <div
              key={label}
              style={{
                flex: '1 1 140px', padding: '18px 20px', borderRadius: 14,
                background: color, border: '1px solid var(--lx-border)',
              }}
            >
              <div style={{ fontSize: 22, marginBottom: 6 }}>{icon}</div>
              <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--lx-text)' }}>{value}</div>
              <div style={{ fontSize: 12, color: 'var(--lx-text-muted)', marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="lx-empty">
            <span className="lx-dots">
              <span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" />
            </span>
            <p>Loading your appointments…</p>
          </div>
        ) : (
          <>
            {/* ── Active Consultation Banner ── */}
            {activeAppt && (
              <div style={{
                marginBottom: 32, padding: '24px 28px', borderRadius: 16,
                background: 'linear-gradient(135deg, rgba(16,185,129,0.18) 0%, rgba(99,102,241,0.14) 100%)',
                border: '1px solid rgba(16,185,129,0.5)',
                boxShadow: '0 0 32px rgba(16,185,129,0.12)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <span style={{
                    width: 10, height: 10, borderRadius: '50%', background: '#10b981',
                    display: 'inline-block', boxShadow: '0 0 8px #10b981', animation: 'lx-pulse 1.5s infinite',
                  }} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    {activeAppt.status === 'active' ? 'Consultation In Progress' : 'Your Consultation Room is Open'}
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--lx-text)', marginBottom: 6 }}>
                  {activeAppt.domain || 'Legal Consultation'}
                </div>
                {activeAppt.lawyer_profiles && (
                  <div style={{ fontSize: 14, color: 'var(--lx-text-muted)', marginBottom: 6 }}>
                    👩‍⚖️ {activeAppt.lawyer_profiles.full_name} · {activeAppt.lawyer_profiles.specialization}
                  </div>
                )}
                {activeAppt.time_slots && (
                  <div style={{ fontSize: 13, color: 'var(--lx-text-subtle)', marginBottom: 18 }}>
                    📅 {fmtDate(activeAppt.time_slots.slot_date)} &nbsp;
                    🕐 {fmtTime(activeAppt.time_slots.start_time)} – {fmtTime(activeAppt.time_slots.end_time)}
                  </div>
                )}
                <button
                  className="lx-btn lx-btn-primary"
                  onClick={() => navigate(`/room/${activeAppt.room_id}`)}
                  style={{ fontSize: 15, padding: '12px 32px', borderRadius: 12 }}
                >
                  ▶ Join Consultation Room
                </button>
              </div>
            )}

            {/* ── Upcoming Appointments ── */}
            <div style={{ marginBottom: 28 }}>
              <div style={{
                fontSize: 13, fontWeight: 700, color: 'var(--lx-text-subtle)',
                textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 14,
              }}>
                📅 Upcoming Appointments
              </div>

              {upcoming.length === 0 && !activeAppt ? (
                <div className="lx-empty" style={{ minHeight: 100 }}>
                  <div style={{ fontSize: 32, marginBottom: 8 }}>📭</div>
                  <p>No upcoming appointments.</p>
                  <Link
                    to="/consult"
                    className="lx-btn lx-btn-primary"
                    style={{ textDecoration: 'none', marginTop: 12, display: 'inline-block' }}
                  >
                    🔍 Find a Lawyer
                  </Link>
                </div>
              ) : upcoming.length === 0 ? (
                <p style={{ color: 'var(--lx-text-muted)', fontSize: 14 }}>
                  No other upcoming appointments.{' '}
                  <Link to="/consult" style={{ color: 'var(--lx-primary)' }}>Book another →</Link>
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {upcoming.map((appt) => {
                    const msTillStart = msUntilStart(appt);
                    const startsInLessThan1h = msTillStart > 0 && msTillStart < 3600_000;
                    return (
                      <div
                        key={appt.id}
                        className="lx-card"
                        style={{
                          padding: '18px 22px',
                          border: startsInLessThan1h ? '1px solid rgba(99,102,241,0.5)' : '1px solid var(--lx-border)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--lx-text)' }}>
                              {appt.domain || 'Legal Consultation'}
                            </div>
                            {appt.lawyer_profiles && (
                              <div style={{ fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 3 }}>
                                👩‍⚖️ {appt.lawyer_profiles.full_name}
                              </div>
                            )}
                          </div>
                          {startsInLessThan1h && (
                            <span style={{
                              fontSize: 12, padding: '3px 10px', borderRadius: 20, fontWeight: 700,
                              background: 'rgba(99,102,241,0.18)', color: 'var(--lx-primary)',
                            }}>
                              ⏱ Starts in {formatCountdown(msTillStart)}
                            </span>
                          )}
                        </div>

                        {appt.time_slots && (
                          <div style={{ display: 'flex', gap: 18, fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 10, flexWrap: 'wrap' }}>
                            <span>📅 {fmtDate(appt.time_slots.slot_date)}</span>
                            <span>🕐 {fmtTime(appt.time_slots.start_time)} – {fmtTime(appt.time_slots.end_time)}</span>
                          </div>
                        )}

                        <div style={{ display: 'flex', gap: 10, marginTop: 14, justifyContent: 'flex-end', flexWrap: 'wrap', alignItems: 'center' }}>
                          <button
                            className="lx-btn lx-btn-ghost"
                            style={{ fontSize: 13 }}
                            onClick={() => handleCancel(appt)}
                            disabled={cancelling === appt.id}
                          >
                            {cancelling === appt.id ? 'Cancelling…' : 'Cancel'}
                          </button>
                          {/* Always-visible Join button — disabled with countdown until slot opens */}
                          {appt.time_slots ? (() => {
                            const start = new Date(`${appt.time_slots.slot_date}T${appt.time_slots.start_time}`).getTime();
                            const msLeft = start - Date.now();
                            if (msLeft > 0) {
                              const totalSec = Math.floor(msLeft / 1000);
                              const h = Math.floor(totalSec / 3600);
                              const m = Math.floor((totalSec % 3600) / 60);
                              const s = totalSec % 60;
                              const countdown = h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${String(s).padStart(2,'0')}s` : `${s}s`;
                              return (
                                <button
                                  className="lx-btn"
                                  disabled
                                  style={{
                                    fontSize: 13, opacity: 0.6, cursor: 'not-allowed',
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
                            return (
                              <button
                                className="lx-btn lx-btn-primary"
                                onClick={() => navigate(`/room/${appt.room_id}`)}
                                style={{ fontSize: 13 }}
                              >
                                ▶ Join Room
                              </button>
                            );
                          })() : (
                            <span style={{ fontSize: 12, color: 'var(--lx-text-subtle)', alignSelf: 'center' }}>
                              🔒 Room opens at slot time
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Quick Actions ── */}
            <div style={{
              padding: '20px 24px', borderRadius: 14, background: 'rgba(255,255,255,0.03)',
              border: '1px solid var(--lx-border)', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center',
            }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--lx-text)', flex: 1, minWidth: 160 }}>
                Need legal help?
              </span>
              <Link to="/consult" className="lx-btn lx-btn-primary" style={{ textDecoration: 'none', fontSize: 13 }}>
                🔍 Find a Lawyer
              </Link>
              <Link to="/chat" className="lx-btn lx-btn-ghost" style={{ textDecoration: 'none', fontSize: 13 }}>
                ⚖️ Ask Legal AI
              </Link>
              <Link to="/my-appointments" className="lx-btn lx-btn-ghost" style={{ textDecoration: 'none', fontSize: 13 }}>
                📋 All Appointments
              </Link>
            </div>
          </>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 80, right: 20,
          background: 'var(--lx-surface)', border: '1px solid var(--lx-border)',
          borderRadius: 10, padding: '12px 20px', fontSize: 14,
          color: 'var(--lx-text)', boxShadow: '0 4px 20px rgba(0,0,0,0.3)', zIndex: 200,
        }}>
          {toast}
        </div>
      )}
    </div>
  );
}
