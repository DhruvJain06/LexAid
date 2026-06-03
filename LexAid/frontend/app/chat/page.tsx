'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import ChatMessage from '@/components/ChatMessage';
import type { Citation } from '@/lib/api';
import { streamChat } from '@/lib/api';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  citations?: Citation[];
}

const QUICK_PROMPTS = [
  'What is the RTI Act and how do I file an application?',
  'Consumer complaint process in India',
  'Domestic violence laws and protection',
  'What is Section 498A IPC?',
  'How to get bail in India?',
  'Rights of a tenant in India',
  'Divorce procedure under Hindu Marriage Act',
  'How to file a police complaint (FIR)?',
  'Property registration process',
  'Consumer Protection Act 2019 — key rights',
];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<(() => void) | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  const sendMessage = useCallback((query: string) => {
    if (!query.trim() || isStreaming) return;

    const userMsgId = crypto.randomUUID();
    const aiMsgId = crypto.randomUUID();

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', content: query.trim() },
      { id: aiMsgId, role: 'ai', content: '' },
    ]);
    setInput('');
    setIsStreaming(true);
    setStreamingId(aiMsgId);

    const abort = streamChat(
      query.trim(),
      // onToken
      (token) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId ? { ...m, content: m.content + token } : m
          )
        );
      },
      // onCitations
      (citations) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId ? { ...m, citations } : m
          )
        );
      },
      // onDone
      () => {
        setIsStreaming(false);
        setStreamingId(null);
      },
      // onError
      (err) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? { ...m, content: `⚠️ Error: ${err}` }
              : m
          )
        );
        setIsStreaming(false);
        setStreamingId(null);
      }
    );

    abortRef.current = abort;
  }, [isStreaming]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="page-content">
      <Navbar />

      <div className="chat-layout">
        {/* ── Sidebar ─────────────────────────────────────── */}
        <aside className="chat-sidebar">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '0 8px',
              marginBottom: 16,
            }}
          >
            <span style={{ fontSize: 18 }}>⚖️</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              Legal Topics
            </span>
          </div>

          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              className="chat-prompt-chip"
              onClick={() => sendMessage(prompt)}
              disabled={isStreaming}
            >
              {prompt}
            </button>
          ))}

          <div style={{ marginTop: 'auto', paddingTop: 24 }}>
            <div className="grounded-badge">
              ⚖️ Grounded in Indian law
            </div>
          </div>
        </aside>

        {/* ── Main chat ───────────────────────────────────── */}
        <div className="chat-main">
          {/* Header */}
          <div
            style={{
              padding: '12px 24px',
              borderBottom: 'var(--border-subtle)',
              background: 'var(--bg-surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <h1 style={{ fontSize: 17, fontWeight: 700, marginBottom: 2 }}>
                Legal AI Assistant
              </h1>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Answers grounded in 6 major Indian Acts
              </p>
            </div>
            <span className="grounded-badge">⚖️ Answers grounded in Indian law</span>
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">⚖️</div>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>
                  Ask a Legal Question
                </h3>
                <p style={{ fontSize: 14, maxWidth: 360 }}>
                  Get answers grounded in the Consumer Protection Act, IPC, RTI
                  Act, CrPC, Hindu Marriage Act, and Transfer of Property Act.
                </p>
                <p style={{ fontSize: 13, color: 'var(--text-subtle)' }}>
                  Try a quick prompt from the sidebar →
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                role={msg.role}
                content={msg.content}
                isStreaming={isStreaming && msg.id === streamingId}
                citations={msg.citations}
              />
            ))}

            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          <div className="chat-input-area">
            <textarea
              ref={textareaRef}
              className="input textarea"
              rows={2}
              placeholder="Ask a legal question… (Shift+Enter for newline, Enter to send)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isStreaming}
              style={{ minHeight: 44, maxHeight: 120 }}
            />
            <button
              className="btn btn-primary"
              onClick={() => sendMessage(input)}
              disabled={isStreaming || !input.trim()}
              style={{ alignSelf: 'flex-end', minWidth: 80 }}
            >
              {isStreaming ? '…' : '↑ Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
