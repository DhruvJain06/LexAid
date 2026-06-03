'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import type { AuditResult, Consultation } from '@/lib/api';
import { endConsultation, getRoom, runAudit, sendMessage } from '@/lib/api';

interface Message {
  id: string;
  sender: 'client' | 'lawyer';
  content: string;
  time: string;
}

function parseTranscript(transcript: string): Message[] {
  if (!transcript) return [];
  return transcript
    .split('\n')
    .filter(Boolean)
    .map((line, i) => {
      const match = line.match(/^\[(CLIENT|LAWYER)\]: (.+)$/);
      if (match) {
        return {
          id: String(i),
          sender: match[1].toLowerCase() as 'client' | 'lawyer',
          content: match[2],
          time: '',
        };
      }
      return { id: String(i), sender: 'client' as const, content: line, time: '' };
    });
}

export default function ConsultationRoomPage() {
  const params = useParams();
  const roomId = params.roomId as string;

  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [senderRole, setSenderRole] = useState<'client' | 'lawyer'>('client');
  const [loading, setLoading] = useState(true);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState('');

  // Audit state
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
  const [auditError, setAuditError] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!roomId) return;
    setLoading(true);
    getRoom(roomId)
      .then((data) => {
        setConsultation(data);
        setMessages(parseTranscript(data.transcript));
      })
      .catch((err: unknown) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || sendingMsg) return;
    const content = input.trim();
    setInput('');
    setSendingMsg(true);

    const tempMsg: Message = {
      id: crypto.randomUUID(),
      sender: senderRole,
      content,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, tempMsg]);

    try {
      await sendMessage(roomId, senderRole, content);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setSendingMsg(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleAudit = async () => {
    setAuditLoading(true);
    setAuditError('');
    setAuditResult(null);
    try {
      const result = await runAudit(roomId);
      setAuditResult(result);
      // Refresh consultation for updated case brief
      const updated = await getRoom(roomId);
      setConsultation(updated);
    } catch (err: unknown) {
      setAuditError((err as Error).message);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleEnd = async () => {
    if (!confirm('End this consultation? This cannot be undone.')) return;
    setEnding(true);
    try {
      await endConsultation(roomId);
      setConsultation((prev) => prev ? { ...prev, status: 'completed' } : prev);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setEnding(false);
    }
  };

  if (loading) {
    return (
      <div className="page-content">
        <Navbar />
        <div className="empty-state" style={{ minHeight: '60vh' }}>
          <div className="loading-dots">
            <span className="loading-dot" /><span className="loading-dot" /><span className="loading-dot" />
          </div>
          <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>Loading consultation room…</p>
        </div>
      </div>
    );
  }

  if (error && !consultation) {
    return (
      <div className="page-content">
        <Navbar />
        <div className="empty-state" style={{ minHeight: '60vh' }}>
          <div className="empty-state-icon">⚠️</div>
          <p className="error-message">{error}</p>
        </div>
      </div>
    );
  }

  const isEnded = consultation?.status === 'completed';

  return (
    <div className="page-content">
      <Navbar />

      <div className="room-layout">
        {/* ── Chat Panel (left 60%) ─────────────────────────── */}
        <div className="room-chat">
          {/* Room header */}
          <div className="room-header">
            <span style={{ fontWeight: 700, fontSize: 15 }}>💬 Consultation Room</span>
            <span className="room-id-badge">
              Room: {roomId.substring(0, 8).toUpperCase()}…
            </span>
            <span
              className={`badge ${
                isEnded
                  ? 'badge-muted'
                  : consultation?.status === 'active'
                  ? 'badge-success'
                  : 'badge-accent'
              }`}
              style={{ marginLeft: 'auto' }}
            >
              {consultation?.status || 'pending'}
            </span>
          </div>

          {/* Messages */}
          <div className="chat-messages" style={{ flex: 1 }}>
            {messages.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">💬</div>
                <p>No messages yet. Start the conversation below.</p>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`chat-message ${msg.sender === 'client' ? 'user' : 'ai'}`}
              >
                <div
                  className={`message-avatar ${
                    msg.sender === 'client' ? 'user-avatar' : 'ai-avatar'
                  }`}
                >
                  {msg.sender === 'client' ? '👤' : '👩‍⚖️'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--text-subtle)',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                    }}
                  >
                    {msg.sender}
                    {msg.time && ` · ${msg.time}`}
                  </div>
                  <div className="message-bubble">{msg.content}</div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          {!isEnded && (
            <div className="chat-input-area">
              {/* Sender toggle */}
              <select
                value={senderRole}
                onChange={(e) => setSenderRole(e.target.value as 'client' | 'lawyer')}
                className="input"
                style={{ width: 100, flexShrink: 0, minHeight: 44 }}
              >
                <option value="client">👤 Client</option>
                <option value="lawyer">👩‍⚖️ Lawyer</option>
              </select>

              <textarea
                className="input textarea"
                rows={2}
                placeholder="Type a message… (Shift+Enter for newline, Enter to send)"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sendingMsg}
                style={{ flex: 1, minHeight: 44, maxHeight: 100 }}
              />
              <button
                className="btn btn-primary"
                onClick={handleSend}
                disabled={sendingMsg || !input.trim()}
                style={{ alignSelf: 'flex-end' }}
              >
                Send
              </button>
            </div>
          )}

          {isEnded && (
            <div
              style={{
                padding: '16px 24px',
                background: 'var(--bg-surface)',
                borderTop: 'var(--border-subtle)',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: 13,
              }}
            >
              🔒 Consultation has ended
            </div>
          )}
        </div>

        {/* ── Guardian Audit Panel (right 40%) ─────────────── */}
        <div className="room-audit">
          <div className="audit-panel-title">
            <span>🛡️</span> Guardian Audit
          </div>

          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.6 }}>
            The Guardian Audit scans your consultation transcript for
            off-platform bypass attempts and generates an AI case brief.
          </p>

          {/* Audit button */}
          <button
            className="btn btn-ghost"
            onClick={handleAudit}
            disabled={auditLoading || messages.length === 0}
            style={{ width: '100%', marginBottom: 20 }}
          >
            {auditLoading ? (
              <>
                Running Audit
                <span className="loading-dots" style={{ marginLeft: 8 }}>
                  <span className="loading-dot" />
                  <span className="loading-dot" />
                  <span className="loading-dot" />
                </span>
              </>
            ) : (
              '🔍 Run Compliance Audit'
            )}
          </button>

          {auditError && <p className="error-message" style={{ marginBottom: 16 }}>{auditError}</p>}

          {/* Audit results */}
          {auditResult && (
            <div className="audit-result">
              {/* Compliance status */}
              <div
                className={`audit-status-row ${
                  auditResult.is_compliant ? 'audit-status-compliant' : 'audit-status-noncompliant'
                }`}
              >
                <span style={{ fontSize: 20 }}>
                  {auditResult.is_compliant ? '✅' : '⚠️'}
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>
                    {auditResult.is_compliant ? 'Compliant' : 'Non-Compliant'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {auditResult.is_compliant
                      ? 'No bypass attempts detected'
                      : `${auditResult.flags.length} issue(s) flagged`}
                  </div>
                </div>
              </div>

              {/* Flags */}
              {auditResult.flags.length > 0 && (
                <div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      marginBottom: 8,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                    }}
                  >
                    Flagged Phrases
                  </div>
                  <ul className="audit-flags-list">
                    {auditResult.flags.map((flag, i) => (
                      <li key={i} className="audit-flag-item">
                        <span>⚠️</span>
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Case brief */}
              {auditResult.case_brief && (
                <div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      marginBottom: 8,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                    }}
                  >
                    AI Case Brief
                  </div>
                  <div className="audit-brief">{auditResult.case_brief}</div>
                </div>
              )}
            </div>
          )}

          {/* Existing case brief if no audit run yet */}
          {!auditResult && consultation?.case_brief && (
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                }}
              >
                Previous Case Brief
              </div>
              <div className="audit-brief">{consultation.case_brief}</div>
            </div>
          )}

          <hr className="divider" />

          {/* End consultation */}
          {!isEnded && (
            <button
              className="btn btn-danger"
              onClick={handleEnd}
              disabled={ending}
              style={{ width: '100%' }}
            >
              {ending ? 'Ending…' : '🔴 End Consultation'}
            </button>
          )}

          {isEnded && (
            <div
              style={{
                textAlign: 'center',
                padding: 16,
                background: 'var(--bg-elevated)',
                borderRadius: 'var(--radius-md)',
                border: 'var(--border-glass)',
                color: 'var(--text-muted)',
                fontSize: 14,
              }}
            >
              ✅ Consultation completed
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
