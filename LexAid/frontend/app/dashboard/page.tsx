'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import type { DashboardEntry } from '@/lib/api';
import { getAllConsultations, getDashboardQueue, getSession } from '@/lib/api';
import { DOMAIN_COLORS } from '@/components/TriageForm';

export default function DashboardPage() {
  const router = useRouter();
  const [queue, setQueue] = useState<DashboardEntry[]>([]);
  const [allConsults, setAllConsults] = useState<DashboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRow, setSelectedRow] = useState<DashboardEntry | null>(null);

  useEffect(() => {
    const session = getSession();
    if (!session.token) {
      router.replace('/login');
      return;
    }
    if (session.role !== 'lawyer') {
      router.replace('/login');
      return;
    }

    setLoading(true);
    Promise.all([getDashboardQueue(), getAllConsultations()])
      .then(([q, all]) => {
        setQueue(Array.isArray(q) ? q : []);
        setAllConsults(Array.isArray(all) ? all : []);
      })
      .catch((err: unknown) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [router]);

  // Derived stats
  const totalCases = allConsults.length;
  const activeNow = allConsults.filter((c) => c.status === 'active').length;
  const completed = allConsults.filter((c) => c.status === 'completed').length;
  const avgScore =
    allConsults.length > 0
      ? (allConsults.reduce((sum, c) => sum + c.match_score, 0) / allConsults.length) * 100
      : 0;

  const STATS = [
    { label: 'Total Cases', value: totalCases, color: 'var(--primary-glow)' },
    { label: 'Active Now', value: activeNow, color: 'var(--success)' },
    { label: 'Completed', value: completed, color: 'var(--text-muted)' },
    { label: 'Avg Match Score', value: `${avgScore.toFixed(0)}%`, color: 'var(--accent-glow)' },
  ];

  if (loading) {
    return (
      <div className="page-content">
        <Navbar />
        <div className="empty-state" style={{ minHeight: '60vh' }}>
          <div className="loading-dots">
            <span className="loading-dot" /><span className="loading-dot" /><span className="loading-dot" />
          </div>
          <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>Loading dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      <Navbar />

      <div className="container" style={{ padding: '40px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span className="badge badge-primary">Lawyer Dashboard</span>
            </div>
            <h1 style={{ fontSize: 'clamp(22px, 4vw, 32px)' }}>
              Consultation <span className="gradient-text">Queue</span>
            </h1>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => window.location.reload()}
          >
            ↻ Refresh
          </button>
        </div>

        {/* Stats row */}
        <div className="dashboard-stats" style={{ marginBottom: 32 }}>
          {STATS.map((s) => (
            <div key={s.label} className="glass-card stat-card">
              <div className="stat-card-value" style={{ color: s.color }}>
                {s.value}
              </div>
              <div className="stat-card-label">{s.label}</div>
            </div>
          ))}
        </div>

        {error && <p className="error-message" style={{ marginBottom: 20 }}>{error}</p>}

        {/* Main content: queue + brief viewer */}
        <div style={{ display: 'grid', gridTemplateColumns: selectedRow ? '1fr 380px' : '1fr', gap: 24 }}>
          {/* Urgent Queue table */}
          <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div
              style={{
                padding: '16px 20px',
                borderBottom: 'var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>🔴 Urgent Queue</h2>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {queue.length} active
              </span>
            </div>

            {queue.length === 0 ? (
              <div className="empty-state" style={{ padding: '48px 24px' }}>
                <div className="empty-state-icon">✅</div>
                <p>No active consultations in the queue.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="queue-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Domain</th>
                      <th>Status</th>
                      <th>Match Score</th>
                      <th>Room</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queue.map((row) => (
                      <tr
                        key={row.consultation_id}
                        className={selectedRow?.consultation_id === row.consultation_id ? 'selected' : ''}
                        onClick={() => setSelectedRow((prev) =>
                          prev?.consultation_id === row.consultation_id ? null : row
                        )}
                      >
                        <td style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-muted)' }}>
                          Client #{String(row.client_id || 0).padStart(4, '0')}
                        </td>
                        <td>
                          <span className={`badge ${DOMAIN_COLORS[row.domain] || 'badge-muted'}`}>
                            {row.domain}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              row.status === 'active'
                                ? 'badge-success'
                                : row.status === 'completed'
                                ? 'badge-muted'
                                : 'badge-accent'
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--accent-glow)' }}>
                          {Math.round(row.match_score * 100)}%
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-subtle)' }}>
                          {row.room_id.substring(0, 8)}…
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <Link
                            href={`/consult/room/${row.room_id}`}
                            className="btn btn-primary btn-sm"
                          >
                            Open Room →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* All cases section */}
            {allConsults.length > queue.length && (
              <>
                <div
                  style={{
                    padding: '16px 20px',
                    borderTop: 'var(--border-subtle)',
                    borderBottom: 'var(--border-subtle)',
                  }}
                >
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-muted)' }}>
                    📁 All Consultations
                  </h3>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="queue-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Domain</th>
                        <th>Status</th>
                        <th>Score</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allConsults.map((row) => (
                        <tr
                          key={row.consultation_id}
                          className={selectedRow?.consultation_id === row.consultation_id ? 'selected' : ''}
                          onClick={() => setSelectedRow((prev) =>
                            prev?.consultation_id === row.consultation_id ? null : row
                          )}
                        >
                          <td style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                            #{row.consultation_id}
                          </td>
                          <td>
                            <span className={`badge ${DOMAIN_COLORS[row.domain] || 'badge-muted'}`}>
                              {row.domain}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                row.status === 'active'
                                  ? 'badge-success'
                                  : row.status === 'completed'
                                  ? 'badge-muted'
                                  : 'badge-accent'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td style={{ fontWeight: 700 }}>
                            {Math.round(row.match_score * 100)}%
                          </td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <Link
                              href={`/consult/room/${row.room_id}`}
                              className="btn btn-ghost btn-sm"
                            >
                              View →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Case Brief viewer */}
          {selectedRow && (
            <div
              className="glass-card"
              style={{ padding: 24, alignSelf: 'flex-start', position: 'sticky', top: 80 }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                }}
              >
                <h3 style={{ fontSize: 15, fontWeight: 700 }}>📄 Case Brief</h3>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSelectedRow(null)}
                >
                  ✕
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  fontSize: 13,
                }}
              >
                <div>
                  <div style={{ color: 'var(--text-subtle)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
                    Consultation ID
                  </div>
                  <div style={{ fontFamily: 'monospace' }}>#{selectedRow.consultation_id}</div>
                </div>

                <div>
                  <div style={{ color: 'var(--text-subtle)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
                    Domain
                  </div>
                  <span className={`badge ${DOMAIN_COLORS[selectedRow.domain] || 'badge-muted'}`}>
                    {selectedRow.domain}
                  </span>
                </div>

                <div>
                  <div style={{ color: 'var(--text-subtle)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
                    Match Score
                  </div>
                  <div style={{ fontWeight: 800, color: 'var(--accent-glow)', fontSize: 20 }}>
                    {Math.round(selectedRow.match_score * 100)}%
                  </div>
                </div>

                <div>
                  <div style={{ color: 'var(--text-subtle)', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
                    AI Case Brief
                  </div>
                  <div className="audit-brief">
                    {selectedRow.case_brief || 'No case brief generated yet. Open the room and run a Guardian Audit.'}
                  </div>
                </div>

                <Link
                  href={`/consult/room/${selectedRow.room_id}`}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', marginTop: 8 }}
                >
                  Open Consultation Room →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
