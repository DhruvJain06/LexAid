import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import VideoCallPanel from '@/components/lexaid/VideoCallPanel';
import DocumentSharePanel from '@/components/lexaid/DocumentSharePanel';
import VoiceInputButton from '@/components/lexaid/VoiceInputButton';
import {
  getSession, getAppointment, startAppointment, completeAppointment,
  getConsultationMessages, sendConsultationMessage,
  subscribeToMessages, subscribeToAppointment, releaseEscrow,
} from '@/lib/lexaid-api';
import type { Appointment, ConsultationMessage } from '@/lib/lexaid-api';

/** Returns ms remaining until the slot's end datetime, or 0 if already past. */
function msUntilSlotEnd(appt: Appointment): number {
  if (!appt.time_slots) return 0;
  const { slot_date, end_time } = appt.time_slots;
  const endMs = new Date(`${slot_date}T${end_time}`).getTime();
  return Math.max(0, endMs - Date.now());
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function fmtDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
}
function fmtSlotTime(t: string) {
  const [h, m] = t.split(':');
  const hour = Number(h);
  return `${hour % 12 || 12}:${m} ${hour < 12 ? 'AM' : 'PM'}`;
}

export default function ConsultationRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const session = getSession();

  const [appt, setAppt] = useState<Appointment | null>(null);
  const [messages, setMessages] = useState<ConsultationMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState('');
  const [violated, setViolated] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [centerTab, setCenterTab] = useState<'video' | 'docs'>('video');
  const autoEndedRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const isVoiceRef = useRef(false);
  const [pendingVoiceSend, setPendingVoiceSend] = useState(false);

  // ── Compliance Audit state ────────────────────────────────────
  const [auditRunning, setAuditRunning] = useState(false);
  const [auditResult, setAuditResult] = useState<{
    isCompliant: boolean;
    flaggedPhrases: { phrase: string; reason: string }[];
    summary: string;
  } | null>(null);

  const senderRole = useMemo<'client' | 'lawyer'>(() => {
    if (!appt || !session.token) return 'client';
    return session.role === 'lawyer' ? 'lawyer' : 'client';
  }, [appt, session]);

  const lawyerProfileId = appt?.lawyer_id ?? 0;
  const isEnded = appt?.status === 'completed' || appt?.status === 'cancelled' || appt?.status === 'violated';

  useEffect(() => {
    if (!roomId) return;
    if (!session.token) { navigate(`/login?next=/room/${roomId}`); return; }

    getAppointment(roomId)
      .then(async (a) => {
        if (!a) { setError('Consultation room not found.'); return; }
        setAppt(a);
        if (a.status === 'violated') setViolated(true);
        // Auto-activate when both parties arrive
        if (a.status === 'booked') {
          await startAppointment(a.id).catch(() => {});
          setAppt((prev) => prev ? { ...prev, status: 'active' } : prev);
        }
        const msgs = await getConsultationMessages(a.id);
        setMessages(msgs);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [roomId]);

  // Realtime subscriptions
  useEffect(() => {
    if (!appt) return;
    const unsubMsgs = subscribeToMessages(appt.id, (msg) => {
      setMessages((prev) => prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]);
    });
    const unsubAppt = subscribeToAppointment(appt.id, (update) => {
      setAppt((prev) => prev ? { ...prev, ...update } : prev);
      if (update.status === 'violated') setViolated(true);
    });
    return () => { unsubMsgs(); unsubAppt(); };
  }, [appt?.id]);

  // Slot countdown timer — auto-closes when the booked slot's end_time is reached
  useEffect(() => {
    if (!appt || isEnded) return;
    const remaining = msUntilSlotEnd(appt);
    setTimeLeft(remaining);
    if (remaining <= 0) return; // slot already expired when page loaded

    const tick = setInterval(() => {
      const ms = msUntilSlotEnd(appt);
      setTimeLeft(ms);
      if (ms <= 0 && !autoEndedRef.current) {
        autoEndedRef.current = true;
        clearInterval(tick);
        // Auto-complete: build transcript and mark session done
        const lines = messages
          .filter((m) => m.sender_role !== 'guardian')
          .map((m) => `[${m.sender_role.toUpperCase()}]: ${m.content}`);
        completeAppointment(appt.id, lines.join('\n')).catch(() => {});
        setAppt((prev) => prev ? { ...prev, status: 'completed' } : prev);
      }
    }, 1000);
    return () => clearInterval(tick);
  }, [appt?.id, isEnded]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || sending || !appt || isEnded) return;
    const content = input.trim();
    const isVoice = isVoiceRef.current;
    setInput('');
    isVoiceRef.current = false;
    setSending(true);
    try {
      await sendConsultationMessage(appt.id, session!.userId ?? 0, senderRole, content, lawyerProfileId, isVoice);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }, [input, sending, appt, isEnded, senderRole, session, lawyerProfileId]);

  // Auto-send after voice transcription fills the input
  useEffect(() => {
    if (!pendingVoiceSend) return;
    setPendingVoiceSend(false);
    if (input.trim()) handleSend();
  }, [pendingVoiceSend]);

  const handleEnd = async () => {
    if (!appt || !confirm('End this consultation? This action cannot be undone.')) return;
    setEnding(true);
    try {
      // Build transcript summary
      const lines = messages
        .filter((m) => m.sender_role !== 'guardian')
        .map((m) => `[${m.sender_role.toUpperCase()}]: ${m.content}`);
      await completeAppointment(appt.id, lines.join('\n'));
      // Release escrowed payment to lawyer now that consultation is complete
      releaseEscrow(appt.id).catch(console.warn);
      setAppt((prev) => prev ? { ...prev, status: 'completed' } : prev);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnding(false);
    }
  };

  // ── Compliance Audit ─────────────────────────────────────────
  const AUDIT_PATTERNS: { pattern: RegExp; reason: string }[] = [
    { pattern: /\b(\+91[\s-]?)?\d{10}\b/,          reason: 'Mobile number shared' },
    { pattern: /whatsapp/i,                          reason: 'Directed to WhatsApp' },
    { pattern: /telegram/i,                          reason: 'Directed to Telegram' },
    { pattern: /\bsignal\b/i,                        reason: 'Directed to Signal' },
    { pattern: /outside\s+(the\s+)?platform/i,       reason: 'Off-platform solicitation' },
    { pattern: /direct(ly)?\s+contact/i,             reason: 'Direct contact request' },
    { pattern: /my\s+(personal|private)\s+email/i,   reason: 'Personal email shared' },
    { pattern: /call\s+me\s+(at|on|directly)/i,      reason: 'Direct call request' },
    { pattern: /meet\s+(me\s+)?(at|in\s+person)/i,   reason: 'In-person meeting request' },
    { pattern: /pay\s+(me\s+)?(directly|cash|upi)/i, reason: 'Direct payment solicitation' },
    { pattern: /my\s+office\s+address/i,             reason: 'Office address shared' },
    { pattern: /without\s+(the\s+)?(platform|lexaid)/i, reason: 'Platform bypass attempt' },
  ];

  const handleAudit = () => {
    if (!appt) return;
    setAuditRunning(true);
    setAuditResult(null);

    // Scan all real (non-guardian) messages
    const chatMessages = messages.filter((m) => m.sender_role !== 'guardian');
    const flaggedPhrases: { phrase: string; reason: string }[] = [];

    for (const msg of chatMessages) {
      for (const { pattern, reason } of AUDIT_PATTERNS) {
        const match = msg.content.match(pattern);
        if (match) {
          flaggedPhrases.push({ phrase: match[0], reason });
        }
      }
    }

    // Also surface any messages already flagged by the Guardian in DB
    for (const msg of messages) {
      if (msg.is_flagged && msg.flag_reason) {
        const alreadyListed = flaggedPhrases.some((f) => f.reason === msg.flag_reason);
        if (!alreadyListed) flaggedPhrases.push({ phrase: '(Guardian flagged)', reason: msg.flag_reason });
      }
    }

    const msgCount = chatMessages.length;
    const domain   = appt.domain || 'Legal';
    const lawyer   = appt.lawyer_profiles?.full_name ?? 'Assigned Lawyer';
    const status   = appt.status === 'completed' ? 'Ended' : appt.status === 'violated' ? 'Terminated (Violation)' : 'In Progress';
    const summary  =
      msgCount === 0
        ? 'No messages recorded yet — cannot generate a case summary.'
        : `[Case Summary — ${domain} Consultation]\n\n` +
          `This consultation comprised ${msgCount} message${msgCount !== 1 ? 's' : ''} in the ${domain.toLowerCase()} domain, handled by Advocate ${lawyer}.\n\n` +
          (flaggedPhrases.length > 0
            ? `⚠️ Compliance Alert: ${flaggedPhrases.length} potential policy violation${flaggedPhrases.length !== 1 ? 's' : ''} detected and flagged for review.\n\n`
            : '✅ No platform violations detected.\n\n') +
          `Session status: ${status}. All communications are logged for compliance and quality assurance.\nThis summary was auto-generated by LexAid Guardian AI.`;

    setTimeout(() => {
      setAuditResult({ isCompliant: flaggedPhrases.length === 0, flaggedPhrases, summary });
      setAuditRunning(false);
    }, 900); // brief processing delay for UX
  };

  if (loading) return (
    <div className="lx-page">
      <LexAidNavbar />
      <div className="lx-empty" style={{ minHeight: '60vh' }}>
        <span className="lx-dots"><span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" /></span>
        <p>Connecting to consultation room…</p>
      </div>
    </div>
  );

  if (error && !appt) return (
    <div className="lx-page">
      <LexAidNavbar />
      <div className="lx-empty" style={{ minHeight: '60vh' }}>
        <div style={{ fontSize: 40 }}>⚠️</div>
        <p style={{ color: '#f87171' }}>{error}</p>
        <button className="lx-btn lx-btn-ghost" onClick={() => navigate(-1)}>← Go back</button>
      </div>
    </div>
  );

  const clientMessages = messages.filter((m) => m.sender_role !== 'guardian');
  const transcript = clientMessages
    .map((m) => `[${m.sender_role.toUpperCase()} ${fmtTime(m.created_at)}]: ${m.content}`)
    .join('\n');

  return (
    <div className="lx-page" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <LexAidNavbar />

      {/* Guardian violation overlay */}
      {violated && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 300,
          background: 'rgba(10,5,5,0.92)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: 32, textAlign: 'center',
        }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🚨</div>
          <h2 style={{ fontSize: 26, fontWeight: 900, color: '#f87171', margin: 0 }}>Consultation Terminated</h2>
          <p style={{ color: '#fca5a5', maxWidth: 480, marginTop: 16, lineHeight: 1.7 }}>
            The LexAid Guardian AI has detected a platform agreement violation.
            This consultation has been <strong>cancelled</strong> and a compliance case has been filed.
          </p>
          {appt?.violation_reason && (
            <div style={{ marginTop: 16, padding: '12px 20px', borderRadius: 10, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5', fontSize: 14 }}>
              Violation: <strong>{appt.violation_reason}</strong>
            </div>
          )}
          <button className="lx-btn lx-btn-ghost" style={{ marginTop: 32 }} onClick={() => navigate('/')}>
            Return to Home
          </button>
        </div>
      )}

      <div className="lx-room">
        {/* ── Chat panel ── */}
        <div className="lx-room-chat">
          {/* Header */}
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--lx-border)', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, fontSize: 14, color: 'var(--lx-text)' }}>💬 Consultation Room</span>
            <span style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--lx-text-subtle)', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: 6 }}>
              {roomId?.slice(0, 8).toUpperCase()}
            </span>
            <span className={`lx-badge ${isEnded ? 'lx-badge-muted' : 'lx-badge-success'}`} style={{ marginLeft: 'auto' }}>
              {appt?.status ?? 'loading'}
            </span>
          </div>

          {/* Appointment info bar */}
          {appt && (
            <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--lx-border)', background: 'rgba(99,102,241,0.06)', display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13 }}>
              {appt.lawyer_profiles && (
                <span style={{ color: 'var(--lx-text-muted)' }}>
                  👩‍⚖️ <strong style={{ color: 'var(--lx-text)' }}>{appt.lawyer_profiles.full_name}</strong>
                </span>
              )}
              {appt.time_slots && (
                <span style={{ color: 'var(--lx-text-muted)' }}>
                  📅 {fmtDate(appt.time_slots.slot_date)} · {fmtSlotTime(appt.time_slots.start_time)}
                </span>
              )}
              <span style={{ color: 'var(--lx-text-muted)' }}>
                🏷️ <strong style={{ color: 'var(--lx-text)' }}>{appt.domain}</strong>
              </span>
            </div>
          )}

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {messages.length === 0 && (
              <div className="lx-empty">
                <div style={{ fontSize: 36 }}>💬</div>
                <p>Consultation started. Type your first message below.</p>
              </div>
            )}
            {messages.map((msg) => {
              const isGuardian = msg.sender_role === 'guardian';
              const isMine = msg.sender_role === senderRole;
              if (isGuardian) return (
                <div key={msg.id} style={{ display: 'flex', justifyContent: 'center' }}>
                  <div style={{
                    maxWidth: '90%', padding: '12px 18px', borderRadius: 12,
                    background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)',
                    color: '#fca5a5', fontSize: 13, lineHeight: 1.65, textAlign: 'center',
                    whiteSpace: 'pre-line',
                  }}>
                    {msg.content}
                  </div>
                </div>
              );
              return (
                <div key={msg.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexDirection: isMine ? 'row-reverse' : 'row' }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                    background: isMine ? 'var(--lx-primary)' : 'rgba(109,95,245,0.15)',
                    border: !isMine ? '1px solid var(--lx-border)' : 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                  }}>
                    {msg.sender_role === 'client' ? '👤' : '👩‍⚖️'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, alignItems: isMine ? 'flex-end' : 'flex-start' }}>
                    <div style={{ fontSize: 10, color: 'var(--lx-text-subtle)', fontWeight: 700, textTransform: 'uppercase' }}>
                      {msg.sender_role} · {fmtTime(msg.created_at)}
                      {msg.is_voice && (
                        <span title="Transcribed from voice" style={{ marginLeft: 5, color: 'var(--lx-primary)', opacity: 0.85 }}>🎙️</span>
                      )}
                    </div>
                    <div style={{
                      maxWidth: 'min(72%, 480px)', padding: '10px 14px',
                      borderRadius: isMine ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
                      background: isMine ? 'var(--lx-primary)' : 'var(--lx-elevated)',
                      border: msg.is_voice
                        ? `1px solid ${isMine ? 'rgba(255,255,255,0.25)' : 'rgba(99,102,241,0.45)'}`
                        : (!isMine ? '1px solid var(--lx-border)' : 'none'),
                      color: 'var(--lx-text)', fontSize: 13, lineHeight: 1.6, wordBreak: 'break-word',
                    }}>
                      {msg.content}
                    </div>
                    {msg.is_voice && (
                      <div style={{ fontSize: 10, color: 'var(--lx-text-subtle)', display: 'flex', alignItems: 'center', gap: 3 }}>
                        🎙️ <span>Voice message — transcribed by Whisper AI</span>
                      </div>
                    )}
                    {msg.is_flagged && (
                      <div style={{ fontSize: 11, color: '#f87171' }}>⚠️ Flagged: {msg.flag_reason}</div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          {!isEnded ? (
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--lx-border)', display: 'flex', flexDirection: 'column', gap: 6, background: 'var(--lx-surface)', flexShrink: 0 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <textarea
                  className="lx-input"
                  rows={2}
                  placeholder={`Message as ${senderRole}… (Enter to send, Shift+Enter for newline)`}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  disabled={sending}
                  style={{ flex: 1, minHeight: 44, maxHeight: 100, resize: 'none' }}
                />
                {/* Voice input — transcribes speech, auto-fills the textarea and sends */}
                <VoiceInputButton
                  disabled={sending}
                  onTranscribed={(text) => {
                    isVoiceRef.current = true;
                    setInput(text);
                    setPendingVoiceSend(true);
                  }}
                  onError={(msg) => setError(msg)}
                />
                <button
                  className="lx-btn lx-btn-primary"
                  onClick={handleSend}
                  disabled={sending || !input.trim()}
                  style={{ alignSelf: 'flex-end', height: 44 }}
                >
                  Send
                </button>
              </div>
              <div style={{ fontSize: 10, color: 'var(--lx-text-subtle)', paddingLeft: 2 }}>
                🎙️ Click the mic to speak — your voice will be transcribed and monitored for compliance
              </div>
            </div>
          ) : (
            <div style={{ padding: '14px', borderTop: '1px solid var(--lx-border)', textAlign: 'center', color: 'var(--lx-text-muted)', fontSize: 13 }}>
              🔒 Consultation has ended
            </div>
          )}
        </div>{/* end lx-room-chat */}

        {/* ── Center panel: Video Call + Document Sharing ── */}
        <div className="lx-room-center">
          {/* Tab switcher */}
          <div style={{
            display: 'flex', gap: 4, padding: '10px 14px',
            borderBottom: '1px solid var(--lx-border)', flexShrink: 0,
            background: 'var(--lx-surface)',
          }}>
            {(['video', 'docs'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setCenterTab(tab)}
                style={{
                  flex: 1, padding: '8px', borderRadius: 8, border: 'none', cursor: 'pointer',
                  fontWeight: 600, fontSize: 13,
                  background: centerTab === tab ? 'var(--lx-primary)' : 'transparent',
                  color: centerTab === tab ? '#fff' : 'var(--lx-text-muted)',
                  transition: 'all 0.2s',
                }}
              >
                {tab === 'video' ? '📹 Video Call' : '📄 Documents'}
              </button>
            ))}
          </div>

          {/* Panel body */}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 16 }}>
            {centerTab === 'video' && roomId && (
              <VideoCallPanel roomId={roomId} myRole={senderRole} isEnded={isEnded} />
            )}
            {centerTab === 'docs' && appt && (
              <DocumentSharePanel appointmentId={appt.id} myRole={senderRole} isEnded={isEnded} />
            )}
          </div>
        </div>

        {/* ── Guardian / Sidebar ── */}
        <div className="lx-room-audit">
          {/* Guardian status */}
          <div style={{ padding: '14px 18px', borderRadius: 12, background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.25)', marginBottom: 4 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--lx-text)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              🛡️ Guardian AI — Active
            </div>
            <p style={{ fontSize: 12, color: 'var(--lx-text-muted)', lineHeight: 1.65, margin: 0 }}>
              Monitoring all messages in real time for bypass attempts. Any policy violation will immediately terminate the session.
            </p>
          </div>

          {/* Slot countdown timer */}
          {appt?.time_slots && (
            <div style={{
              padding: '14px 18px', borderRadius: 12,
              background: isEnded
                ? 'rgba(255,255,255,0.03)'
                : timeLeft < 5 * 60 * 1000
                  ? 'rgba(239,68,68,0.1)'
                  : 'rgba(16,185,129,0.07)',
              border: `1px solid ${isEnded ? 'var(--lx-border)' : timeLeft < 5 * 60 * 1000 ? 'rgba(239,68,68,0.35)' : 'rgba(16,185,129,0.25)'}`,
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--lx-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
                ⏱ Session Window
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--lx-text-muted)', marginBottom: 6 }}>
                <span>{fmtSlotTime(appt.time_slots.start_time)}</span>
                <span>→</span>
                <span>{fmtSlotTime(appt.time_slots.end_time)}</span>
              </div>
              {isEnded ? (
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--lx-text-muted)', textAlign: 'center' }}>Session ended</div>
              ) : (
                <div style={{ textAlign: 'center' }}>
                  <div style={{
                    fontSize: 28, fontWeight: 900,
                    color: timeLeft < 5 * 60 * 1000 ? '#f87171' : '#6ee7b7',
                    fontVariantNumeric: 'tabular-nums', letterSpacing: 1,
                  }}>
                    {formatCountdown(timeLeft)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--lx-text-subtle)', marginTop: 2 }}>
                    {timeLeft < 5 * 60 * 1000 ? '⚠ Less than 5 min remaining' : 'remaining'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Problem brief */}
          {appt?.problem_description && (
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--lx-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>
                Client's Problem
              </div>
              <div style={{ fontSize: 12, color: 'var(--lx-text-muted)', lineHeight: 1.65, padding: '12px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, border: '1px solid var(--lx-border)' }}>
                {appt.problem_description}
              </div>
            </div>
          )}

          {/* Transcript toggle */}
          <div>
            <button
              className="lx-btn lx-btn-ghost"
              onClick={() => setTranscriptOpen((o) => !o)}
              disabled={clientMessages.length === 0}
              style={{ width: '100%' }}
            >
              {transcriptOpen ? '🔼 Hide Transcript' : '📄 View Full Transcript'}
            </button>
            {transcriptOpen && (
              <div style={{ marginTop: 10, padding: 12, background: 'rgba(255,255,255,0.02)', borderRadius: 8, border: '1px solid var(--lx-border)', maxHeight: 260, overflowY: 'auto' }}>
                <pre style={{ fontSize: 11, color: 'var(--lx-text-muted)', whiteSpace: 'pre-wrap', margin: 0, lineHeight: 1.7 }}>
                  {transcript || 'No messages yet.'}
                </pre>
              </div>
            )}
          </div>

          <div style={{ height: 1, background: 'var(--lx-border)' }} />

          {/* ── Compliance Audit ── */}
          <div>
            <button
              className="lx-btn lx-btn-ghost"
              onClick={handleAudit}
              disabled={auditRunning || messages.filter((m) => m.sender_role !== 'guardian').length === 0}
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            >
              {auditRunning
                ? <><span className="lx-dots" style={{ display: 'inline-flex', gap: 3 }}><span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" /></span> Analysing…</>
                : '🔍 Run Compliance Audit'}
            </button>

            {auditResult && (
              <div style={{
                marginTop: 10, borderRadius: 10, overflow: 'hidden',
                border: `1px solid ${auditResult.isCompliant ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
              }}>
                {/* Status badge */}
                <div style={{
                  padding: '10px 14px', fontWeight: 700, fontSize: 13,
                  display: 'flex', alignItems: 'center', gap: 7,
                  background: auditResult.isCompliant ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.12)',
                  color: auditResult.isCompliant ? '#10b981' : '#f87171',
                }}>
                  {auditResult.isCompliant
                    ? '✅ Compliant — No violations found'
                    : `⚠️ ${auditResult.flaggedPhrases.length} violation${auditResult.flaggedPhrases.length !== 1 ? 's' : ''} detected`}
                </div>

                {/* Flagged phrases */}
                {auditResult.flaggedPhrases.length > 0 && (
                  <div style={{ padding: '10px 14px', borderTop: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.05)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#f87171', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
                      Flagged Phrases
                    </div>
                    {auditResult.flaggedPhrases.map((f, i) => (
                      <div key={i} style={{ marginBottom: 6, fontSize: 12 }}>
                        <code style={{
                          background: 'rgba(239,68,68,0.15)', padding: '1px 6px',
                          borderRadius: 4, color: '#fca5a5', fontSize: 11,
                        }}>
                          {f.phrase}
                        </code>
                        <span style={{ color: 'var(--lx-text-muted)', marginLeft: 6 }}>{f.reason}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* AI case summary */}
                <div style={{ padding: '10px 14px', borderTop: `1px solid ${auditResult.isCompliant ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`, background: 'rgba(255,255,255,0.02)' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--lx-text-subtle)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>
                    Case Summary
                  </div>
                  <pre style={{ fontSize: 11, color: 'var(--lx-text-muted)', whiteSpace: 'pre-wrap', margin: 0, lineHeight: 1.7 }}>
                    {auditResult.summary}
                  </pre>
                </div>
              </div>
            )}
          </div>

          <div style={{ height: 1, background: 'var(--lx-border)' }} />

          {/* End / completed */}
          {!isEnded ? (
            <button className="lx-btn lx-btn-danger" onClick={handleEnd} disabled={ending} style={{ width: '100%' }}>
              {ending ? 'Ending…' : '🔴 End Consultation'}
            </button>
          ) : (
            <div style={{ textAlign: 'center', padding: 14, background: appt?.status === 'violated' ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.06)', borderRadius: 10, border: `1px solid ${appt?.status === 'violated' ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.2)'}`, color: appt?.status === 'violated' ? '#f87171' : '#6ee7b7', fontSize: 13 }}>
              {appt?.status === 'violated' ? '⛔ Terminated by Guardian' : '✅ Consultation completed'}
            </div>
          )}

          {/* Navigate away */}
          {isEnded && (
            <button className="lx-btn lx-btn-ghost" onClick={() => navigate('/my-appointments')} style={{ width: '100%' }}>
              View My Appointments →
            </button>
          )}

          {/* Platform notice */}
          <div style={{ fontSize: 11, color: 'var(--lx-text-subtle)', lineHeight: 1.6, padding: '10px', background: 'rgba(239,68,68,0.06)', borderRadius: 8, border: '1px solid rgba(239,68,68,0.15)' }}>
            ⚠️ Do not share personal contact info, payment details, or attempt to communicate outside this platform. Violations are logged and actioned.
          </div>
        </div>
      </div>
    </div>
  );
}

