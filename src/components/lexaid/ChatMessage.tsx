import { useState } from 'react';
import type { Citation } from '@/lib/lexaid-api';

interface ChatMessageProps {
  role: 'user' | 'ai';
  content: string;
  isStreaming?: boolean;
  citations?: Citation[];
  /** Whether this message is currently being spoken via TTS */
  isSpeaking?: boolean;
  /** Called when the user clicks Listen / Stop on this message */
  onToggleSpeak?: (content: string) => void;
}

/** Speaker icon — solid when speaking, outline when idle */
function SpeakerIcon({ speaking }: { speaking: boolean }) {
  return speaking ? (
    // Animated sound-wave icon when active
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
    </svg>
  ) : (
    // Outline mic/speaker when idle
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
    </svg>
  );
}

export default function ChatMessage({
  role, content, isStreaming = false, citations = [],
  isSpeaking = false, onToggleSpeak,
}: ChatMessageProps) {
  const [showCitations, setShowCitations] = useState(false);

  const canSpeak = role === 'ai' && !isStreaming && content.trim().length > 0 && typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <div className={`lx-chat-msg ${role}`}>
      <div className={`lx-msg-avatar ${role}`}>
        {role === 'user' ? '👤' : '⚖️'}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
        <div className={`lx-msg-bubble${isStreaming ? ' lx-cursor' : ''}`}>
          {content}
        </div>

        {/* TTS + Citations row */}
        {role === 'ai' && !isStreaming && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* Listen / Stop button */}
            {canSpeak && onToggleSpeak && (
              <button
                onClick={() => onToggleSpeak(content)}
                title={isSpeaking ? 'Stop speaking' : 'Read aloud'}
                aria-label={isSpeaking ? 'Stop speaking' : 'Read aloud'}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                  cursor: 'pointer', border: '1px solid',
                  borderColor: isSpeaking ? 'rgba(99,102,241,0.5)' : 'var(--lx-border)',
                  background: isSpeaking ? 'rgba(99,102,241,0.12)' : 'transparent',
                  color: isSpeaking ? 'var(--lx-primary)' : 'var(--lx-text-subtle)',
                  transition: 'all 0.2s',
                }}
              >
                <SpeakerIcon speaking={isSpeaking} />
                {isSpeaking ? 'Stop' : 'Listen'}
                {isSpeaking && (
                  <span style={{ display: 'inline-flex', gap: 2, alignItems: 'center', marginLeft: 2 }}>
                    {[0, 0.15, 0.3].map((delay) => (
                      <span key={delay} style={{
                        width: 3, height: 10, background: 'var(--lx-primary)', borderRadius: 2,
                        animation: 'lx-wave 0.8s ease-in-out infinite',
                        animationDelay: `${delay}s`,
                      }} />
                    ))}
                  </span>
                )}
              </button>
            )}

            {/* Citations toggle */}
            {citations.length > 0 && (
              <button
                onClick={() => setShowCitations((v) => !v)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--lx-text-muted)', fontWeight: 600,
                  fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, padding: 0,
                }}
              >
                <span>{showCitations ? '▲' : '▼'}</span>
                <span>{citations.length} source{citations.length !== 1 ? 's' : ''} cited</span>
              </button>
            )}
          </div>
        )}

        {/* Citations panel */}
        {role === 'ai' && !isStreaming && showCitations && citations.length > 0 && (
          <div style={{
            padding: '10px 14px',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--lx-border)',
            borderRadius: 12,
            fontSize: 12,
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {citations.map((c, i) => (
                <div key={i} style={{
                  padding: '10px 12px',
                  background: 'rgba(109,95,245,0.08)',
                  border: '1px solid rgba(109,95,245,0.2)',
                  borderRadius: 8,
                }}>
                  <div style={{ color: '#a89cf7', fontWeight: 600, marginBottom: 2 }}>
                    📚 {c.source}
                  </div>
                  {c.section && (
                    <div style={{ color: 'var(--lx-text-subtle)', fontSize: 11 }}>§ {c.section}</div>
                  )}
                  {c.snippet && (
                    <div style={{ color: 'var(--lx-text-muted)', fontStyle: 'italic', marginTop: 4, fontSize: 12 }}>
                      "{c.snippet}"
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
