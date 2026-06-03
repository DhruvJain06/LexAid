'use client';

import { useState } from 'react';
import type { Citation } from '@/lib/api';

interface ChatMessageProps {
  role: 'user' | 'ai';
  content: string;
  isStreaming?: boolean;
  citations?: Citation[];
}

export default function ChatMessage({
  role,
  content,
  isStreaming = false,
  citations = [],
}: ChatMessageProps) {
  const [showCitations, setShowCitations] = useState(false);

  return (
    <div className={`chat-message ${role === 'user' ? 'user' : 'ai'}`}>
      {/* Avatar */}
      <div className={`message-avatar ${role === 'user' ? 'user-avatar' : 'ai-avatar'}`}>
        {role === 'user' ? '👤' : '⚖️'}
      </div>

      {/* Bubble + citations */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
        <div className="message-bubble">
          {/* Content with preserved newlines */}
          <span style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {content}
          </span>
          {/* Blinking cursor during streaming */}
          {isStreaming && <span className="cursor-blink" aria-hidden="true" />}
        </div>

        {/* Citations (only on AI messages, after stream completes) */}
        {role === 'ai' && !isStreaming && citations.length > 0 && (
          <div className="citations-panel">
            <button
              className="citations-toggle"
              onClick={() => setShowCitations((v) => !v)}
            >
              <span>{showCitations ? '▲' : '▼'}</span>
              <span>
                {citations.length} source{citations.length !== 1 ? 's' : ''} cited
              </span>
            </button>

            {showCitations && (
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                {citations.map((c, i) => (
                  <div key={i} className="citation-card">
                    <div className="citation-source">📚 {c.source}</div>
                    {c.section && (
                      <div className="citation-section">§ {c.section}</div>
                    )}
                    {c.snippet && (
                      <div className="citation-snippet">"{c.snippet}"</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
