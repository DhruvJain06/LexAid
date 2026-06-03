import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import {
  getSession, getLawyerProfile, getLawyerAppointments,
  getNotifications, markAllNotificationsRead,
  subscribeToNotifications, subscribeToLawyerAppointments,
  expireStaleAppointments,
} from '@/lib/lexaid-api';
import type { Appointment, AppNotification, LawyerProfile } from '@/lib/lexaid-api';

function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}
function fmtTime(t: string) {
  const [h, m] = t.split(':');
  const hour = Number(h);
  return `${hour % 12 || 12}:${m} ${hour < 12 ? 'AM' : 'PM'}`;
}

const STATUS_COLORS: Record<string, string> = {
  booked: 'lx-badge-accent',
  active: 'lx-badge-success',
  completed: 'lx-badge-muted',
  cancelled: 'lx-badge-muted',
  violated: 'lx-badge-criminal',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const session = getSession();
  const [profile, setProfile] = useState<LawyerProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'history' | 'notifications'>('upcoming');

  useEffect(() => {
    if (!session || session.role !== 'lawyer') { navigate('/login'); return; }
    const lawyerId = session.userId ?? 0;

    // Resolve profile.id first, then expire stale appointments and load fresh data
    getLawyerProfile(lawyerId).then(async (p) => {
      if (p && !p.is_profile_complete) { navigate('/lawyer/setup'); return; }
      setProfile(p);

      // Auto-complete any booked/active appointments whose slot window has closed
      if (p?.id) await expireStaleAppointments(p.id).catch(() => {});

      const [appts, notifs] = await Promise.all([
        getLawyerAppointments(lawyerId),
        getNotifications(lawyerId),
      ]);
      setAppointments(appts);
      setNotifications(notifs);
    }).finally(() => setLoading(false));

    // Realtime: new notifications
    const unsubNotifs = subscribeToNotifications(lawyerId, (n) => {
      setNotifications((prev) => [n, ...prev]);
    });

    // Realtime: new bookings + status changes (async — resolves profile.id internally)
    let unsubAppts: (() => void) | null = null;
    subscribeToLawyerAppointments(
      lawyerId,
      (newAppt) => {
        setAppointments((prev) => {
          if (prev.some((a) => a.id === newAppt.id)) return prev;
          return [newAppt, ...prev];
        });
        setActiveTab('upcoming');
      },
      (updated) => {
        setAppointments((prev) =>
          prev.map((a) => (a.id === updated.id ? { ...a, ...updated } : a)),
        );
      },
    ).then((unsub) => { unsubAppts = unsub; });

    return () => {
      unsubNotifs();
      unsubAppts?.();
    };
  }, []);

  const upcoming = appointments.filter((a) => a.status === 'booked' || a.status === 'active');
  const history  = appointments.filter((a) => a.status === 'completed' || a.status === 'cancelled' || a.status === 'violated');
  const unread   = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async () => {
    if (!session) return;
    await markAllNotificationsRead(session.userId ?? 0);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  if (loading) return (
    <div className="lx-page">
      <LexAidNavbar />
      <div className="lx-empty"><span className="lx-dots"><span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" /></span><p>Loading dashboard…</p></div>
    </div>
  );

  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 20px 80px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--lx-text)', margin: 0 }}>
              ⚖️ {profile?.full_name ?? session?.email ?? 'Lawyer'}'s Dashboard
            </h1>
            <p style={{ color: 'var(--lx-text-muted)', marginTop: 6, fontSize: 14 }}>
              {profile?.specialization} · {profile?.experience_years}y exp · ₹{profile?.fee_per_hour}/hr
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to="/lawyer/slots" className="lx-btn lx-btn-ghost" style={{ fontSize: 13 }}>📅 Manage Slots</Link>
            <Link to="/lawyer/setup" className="lx-btn lx-btn-ghost" style={{ fontSize: 13 }}>✏️ Edit Profile</Link>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 28 }}>
          {[
            { label: 'Upcoming', value: upcoming.length, icon: '📅', color: 'rgba(99,102,241,0.15)' },
            { label: 'Completed', value: history.filter((a) => a.status === 'completed').length, icon: '✅', color: 'rgba(16,185,129,0.12)' },
            { label: 'Unread Alerts', value: unread, icon: '🔔', color: unread > 0 ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.04)' },
          ].map(({ label, value, icon, color }) => (
            <div key={label} className="lx-card" style={{ padding: '20px 24px', textAlign: 'center', background: color }}>
              <div style={{ fontSize: 28 }}>{icon}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--lx-text)', marginTop: 6 }}>{value}</div>
              <div style={{ fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Profile setup CTA */}
        {!profile && (
          <div className="lx-card" style={{ padding: 20, marginBottom: 24, border: '1px solid var(--lx-primary)', background: 'rgba(99,102,241,0.08)', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 32 }}>📋</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: 'var(--lx-text)' }}>Complete your profile to appear in lawyer search results</div>
              <div style={{ fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 4 }}>Clients can't find you until your profile is complete.</div>
            </div>
            <Link to="/lawyer/setup" className="lx-btn lx-btn-primary">Complete Profile →</Link>
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--lx-border)', paddingBottom: 0 }}>
          {([
            ['upcoming', `Upcoming (${upcoming.length})`],
            ['history', `History (${history.length})`],
            ['notifications', `Notifications${unread > 0 ? ` (${unread})` : ''}`],
          ] as [typeof activeTab, string][]).map(([tab, label]) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '10px 18px', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 14, fontWeight: activeTab === tab ? 700 : 400,
                color: activeTab === tab ? 'var(--lx-primary)' : 'var(--lx-text-muted)',
                borderBottom: activeTab === tab ? '2px solid var(--lx-primary)' : '2px solid transparent',
                marginBottom: -1, transition: 'color 0.15s',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Upcoming appointments */}
        {activeTab === 'upcoming' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {upcoming.length === 0 ? (
              <div className="lx-empty">
                <div style={{ fontSize: 36 }}>📅</div>
                <p>No upcoming appointments. <Link to="/lawyer/slots" style={{ color: 'var(--lx-primary)' }}>Add time slots</Link> to start receiving bookings.</p>
              </div>
            ) : upcoming.map((a) => (
              <AppointmentCard key={a.id} appt={a} onJoin={() => navigate(`/room/${a.room_id}`)} />
            ))}
          </div>
        )}

        {/* History */}
        {activeTab === 'history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {history.length === 0 ? (
              <div className="lx-empty"><div style={{ fontSize: 36 }}>📋</div><p>No past consultations yet.</p></div>
            ) : history.map((a) => (
              <AppointmentCard key={a.id} appt={a} />
            ))}
          </div>
        )}

        {/* Notifications */}
        {activeTab === 'notifications' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {unread > 0 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }}>
                <button className="lx-btn lx-btn-ghost" style={{ fontSize: 13 }} onClick={handleMarkRead}>Mark all read</button>
              </div>
            )}
            {notifications.length === 0 ? (
              <div className="lx-empty"><div style={{ fontSize: 36 }}>🔔</div><p>No notifications yet.</p></div>
            ) : notifications.map((n) => (
              <div key={n.id} className="lx-card" style={{
                padding: '14px 18px', display: 'flex', gap: 14, alignItems: 'flex-start',
                background: n.is_read ? 'transparent' : 'rgba(99,102,241,0.07)',
                border: `1px solid ${n.is_read ? 'var(--lx-border)' : 'rgba(99,102,241,0.3)'}`,
              }}>
                <div style={{ fontSize: 22, flexShrink: 0 }}>
                  {n.type === 'booking' ? '📅' : n.type === 'violation' ? '🚨' : n.type === 'cancellation' ? '❌' : '🔔'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--lx-text)' }}>{n.title}</div>
                  <div style={{ fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 4, lineHeight: 1.5 }}>{n.body}</div>
                  <div style={{ fontSize: 11, color: 'var(--lx-text-subtle)', marginTop: 6 }}>
                    {new Date(n.created_at).toLocaleString('en-IN')}
                  </div>
                </div>
                {!n.is_read && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--lx-primary)', flexShrink: 0, marginTop: 6 }} />}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AppointmentCard({ appt, onJoin }: { appt: Appointment; onJoin?: () => void }) {
  // Join is valid only within the slot's time window (slot start → slot end)
  const withinWindow = (() => {
    if (!appt.time_slots) return false;
    const { slot_date, start_time, end_time } = appt.time_slots;
    const now = Date.now();
    const start = new Date(`${slot_date}T${start_time}`).getTime();
    const end   = new Date(`${slot_date}T${end_time}`).getTime();
    return now >= start && now <= end;
  })();
  const canJoin = onJoin && (appt.status === 'booked' || appt.status === 'active') && withinWindow;

  return (
    <div className="lx-card" style={{ padding: '18px 22px', display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--lx-text)' }}>
            {appt.domain || 'General Consultation'}
          </span>
          <span className={`lx-badge ${STATUS_COLORS[appt.status] ?? 'lx-badge-muted'}`}>{appt.status}</span>
        </div>
        {appt.time_slots && (
          <div style={{ marginTop: 8, fontSize: 13, color: 'var(--lx-text-muted)', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <span>📅 {fmtDate(appt.time_slots.slot_date)}</span>
            <span>🕐 {fmtTime(appt.time_slots.start_time)} – {fmtTime(appt.time_slots.end_time)}</span>
          </div>
        )}
        {appt.problem_description && (
          <div style={{ marginTop: 8, fontSize: 13, color: 'var(--lx-text-subtle)', lineHeight: 1.5, maxWidth: 600 }}>
            {appt.problem_description.slice(0, 120)}{appt.problem_description.length > 120 ? '…' : ''}
          </div>
        )}
        {appt.violation_reason && (
          <div style={{ marginTop: 8, fontSize: 12, color: '#f87171' }}>⚠️ {appt.violation_reason}</div>
        )}
        {/* Show a note when the slot window hasn't started yet */}
        {onJoin && (appt.status === 'booked' || appt.status === 'active') && !withinWindow && appt.time_slots && (() => {
          const start = new Date(`${appt.time_slots.slot_date}T${appt.time_slots.start_time}`).getTime();
          return Date.now() < start ? (
            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--lx-text-subtle)' }}>
              🔒 Room opens at {fmtTime(appt.time_slots.start_time)} on {fmtDate(appt.time_slots.slot_date)}
            </div>
          ) : null;
        })()}
      </div>
      {canJoin && (
        <button className="lx-btn lx-btn-primary" onClick={onJoin} style={{ flexShrink: 0 }}>
          ▶ Join Room
        </button>
      )}
    </div>
  );
}
