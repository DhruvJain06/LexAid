import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import { getSession, getLawyerProfile, getLawyerSlots, createSlots, deleteSlot, cleanExpiredSlots } from '@/lib/lexaid-api';
import type { TimeSlot, LawyerProfile } from '@/lib/lexaid-api';

const HOUR_SLOTS = [
  '09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00',
];

function addDays(d: Date, n: number) {
  const r = new Date(d); r.setDate(r.getDate() + n); return r;
}
function fmt(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function dayLabel(d: Date) {
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}

export default function SlotManagerPage() {
  const navigate = useNavigate();
  const session = getSession();
  const [profile, setProfile] = useState<LawyerProfile | null>(null);
  const [weekStart, setWeekStart] = useState<Date>(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); return d;
  });
  const [existingSlots, setExistingSlots] = useState<TimeSlot[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set()); // 'YYYY-MM-DD|HH:MM'
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  useEffect(() => {
    if (!session || session.role !== 'lawyer') { navigate('/login'); return; }
    getLawyerProfile(session.userId ?? 0).then((p) => {
      if (!p?.is_profile_complete) { navigate('/lawyer/setup'); return; }
      setProfile(p);
      refreshSlots(p.id);
    });
  }, []);

  const refreshSlots = async (lid: number) => {
    setLoading(true);
    try {
      // Remove unbooked expired slots from DB first, then reload
      await cleanExpiredSlots(lid);
      const slots = await getLawyerSlots(lid, fmt(weekStart));
      // Extra client-side guard: drop any slot whose end_time has passed today
      const now = new Date();
      const todayStr = fmt(now);
      const nowTime = now.toTimeString().slice(0, 8);
      setExistingSlots(slots.filter((s) => {
        if (s.slot_date > todayStr) return true;
        if (s.slot_date === todayStr) return s.end_time > nowTime;
        return false;
      }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (profile) refreshSlots(profile.id);
    setSelected(new Set());
  }, [weekStart]);

  const key = (date: string, time: string) => `${date}|${time}`;

  const isExisting = (date: string, time: string) =>
    existingSlots.some((s) => s.slot_date === date && s.start_time.slice(0, 5) === time);

  const getExisting = (date: string, time: string) =>
    existingSlots.find((s) => s.slot_date === date && s.start_time.slice(0, 5) === time);

  const toggle = (date: string, time: string) => {
    const k = key(date, time);
    if (isExisting(date, time)) return; // can't toggle already-saved slots via this UI
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });
  };

  const saveSelected = async () => {
    if (!profile || selected.size === 0) return;
    setSaving(true);
    try {
      const rows = Array.from(selected).map((k) => {
        const [date, start] = k.split('|');
        const endH = String(Number(start.split(':')[0]) + 1).padStart(2, '0');
        return { slot_date: date, start_time: start + ':00', end_time: endH + ':00:00' };
      });
      await createSlots(profile.id, rows);
      setSelected(new Set());
      await refreshSlots(profile.id);
      showToast(`✅ ${rows.length} slot(s) added`);
    } catch (e) {
      showToast('⚠️ ' + (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slot: TimeSlot) => {
    if (slot.is_booked) { showToast('Cannot delete a booked slot.'); return; }
    setDeleting(slot.id);
    try {
      await deleteSlot(slot.id);
      setExistingSlots((prev) => prev.filter((s) => s.id !== slot.id));
      showToast('Slot removed.');
    } catch {
      showToast('Failed to remove slot.');
    } finally {
      setDeleting(null);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const cellStyle = (date: string, time: string): React.CSSProperties => {
    const ex = getExisting(date, time);
    const sel = selected.has(key(date, time));
    const isPast = new Date(`${date}T${time}`) < new Date();
    if (ex) return {
      background: ex.is_booked ? 'rgba(16,185,129,0.25)' : 'rgba(99,102,241,0.2)',
      border: `1px solid ${ex.is_booked ? '#10b981' : 'var(--lx-primary)'}`,
      color: ex.is_booked ? '#10b981' : 'var(--lx-primary)',
      borderRadius: 8, padding: '6px 4px', fontSize: 11, fontWeight: 700,
      cursor: ex.is_booked ? 'default' : 'pointer', textAlign: 'center',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
    };
    if (sel) return {
      background: 'rgba(99,102,241,0.35)', border: '1px solid var(--lx-primary)',
      color: 'var(--lx-primary)', borderRadius: 8, padding: '6px 4px', fontSize: 11,
      fontWeight: 700, cursor: 'pointer', textAlign: 'center',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    };
    return {
      background: isPast ? 'rgba(255,255,255,0.02)' : 'transparent',
      border: '1px solid var(--lx-border)', borderRadius: 8, padding: '6px 4px',
      fontSize: 11, color: isPast ? 'var(--lx-text-subtle)' : 'var(--lx-text-muted)',
      cursor: isPast ? 'not-allowed' : 'pointer', textAlign: 'center',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      opacity: isPast ? 0.4 : 1,
    };
  };

  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '32px 20px 80px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--lx-text)', margin: 0 }}>📅 Manage Availability</h1>
            <p style={{ color: 'var(--lx-text-muted)', marginTop: 6, fontSize: 14 }}>
              Click cells to select slots, then save. Purple = available · Green = booked.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button className="lx-btn lx-btn-ghost" onClick={() => setWeekStart((d) => addDays(d, -7))}>← Prev</button>
            <button className="lx-btn lx-btn-ghost" onClick={() => { const d = new Date(); d.setHours(0,0,0,0); setWeekStart(d); }}>Today</button>
            <button className="lx-btn lx-btn-ghost" onClick={() => setWeekStart((d) => addDays(d, 7))}>Next →</button>
          </div>
        </div>

        {loading ? (
          <div className="lx-empty"><div style={{ fontSize: 32 }}>⏳</div><p>Loading slots…</p></div>
        ) : (
          <div className="lx-card" style={{ padding: 0, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--lx-border)' }}>
                  <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 12, color: 'var(--lx-text-subtle)', fontWeight: 600, width: 70 }}>Time</th>
                  {days.map((d) => (
                    <th key={fmt(d)} style={{ padding: '14px 8px', textAlign: 'center', fontSize: 12, color: 'var(--lx-text-muted)', fontWeight: 600 }}>
                      {dayLabel(d)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HOUR_SLOTS.map((time) => (
                  <tr key={time} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <td style={{ padding: '8px 16px', fontSize: 12, color: 'var(--lx-text-subtle)', fontWeight: 600, whiteSpace: 'nowrap' }}>{time}</td>
                    {days.map((d) => {
                      const date = fmt(d);
                      const ex = getExisting(date, time);
                      return (
                        <td key={date} style={{ padding: 4 }} onClick={() => toggle(date, time)}>
                          <div style={cellStyle(date, time)}>
                            {ex?.is_booked ? '🔒' : ex ? (
                              <span
                                style={{ cursor: 'pointer' }}
                                onClick={(e) => { e.stopPropagation(); handleDelete(ex); }}
                                title="Remove slot"
                              >
                                {deleting === ex.id ? '…' : '✓ ×'}
                              </span>
                            ) : selected.has(key(date, time)) ? '✓' : ''}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Save bar */}
        {selected.size > 0 && (
          <div style={{
            position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
            display: 'flex', alignItems: 'center', gap: 16,
            background: 'var(--lx-surface)', border: '1px solid var(--lx-border)',
            borderRadius: 14, padding: '12px 24px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
            zIndex: 100,
          }}>
            <span style={{ color: 'var(--lx-text-muted)', fontSize: 14 }}>{selected.size} slot(s) selected</span>
            <button className="lx-btn lx-btn-ghost" onClick={() => setSelected(new Set())}>Clear</button>
            <button className="lx-btn lx-btn-primary" onClick={saveSelected} disabled={saving} style={{ minWidth: 120 }}>
              {saving ? 'Saving…' : 'Save Slots'}
            </button>
          </div>
        )}

        {/* Legend */}
        <div style={{ display: 'flex', gap: 20, marginTop: 20, flexWrap: 'wrap' }}>
          {[
            { color: 'rgba(99,102,241,0.2)', border: 'var(--lx-primary)', label: 'Available (click × to remove)' },
            { color: 'rgba(16,185,129,0.25)', border: '#10b981', label: 'Booked by client' },
            { color: 'rgba(99,102,241,0.35)', border: 'var(--lx-primary)', label: 'Newly selected' },
          ].map(({ color, border, label }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 24, height: 16, borderRadius: 4, background: color, border: `1px solid ${border}` }} />
              <span style={{ fontSize: 12, color: 'var(--lx-text-muted)' }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', top: 80, right: 20,
          background: 'var(--lx-surface)', border: '1px solid var(--lx-border)',
          borderRadius: 10, padding: '12px 20px', fontSize: 14,
          color: 'var(--lx-text)', boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          zIndex: 200,
        }}>
          {toast}
        </div>
      )}
    </div>
  );
}
