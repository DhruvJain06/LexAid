import { useCallback, useEffect, useRef, useState } from 'react';
import LexAidNavbar from '@/components/lexaid/Navbar';
import ChatMessage from '@/components/lexaid/ChatMessage';
import VoiceMicButton from '@/components/lexaid/VoiceMicButton';
import type { Citation } from '@/lib/lexaid-api';
import { streamChat } from '@/lib/lexaid-api';
import { useLanguage } from '@/contexts/LanguageContext';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  citations: Citation[];
}

const QUICK_PROMPTS_EN = [
  'What are my rights if my landlord refuses to return my deposit?',
  'How do I file an RTI application?',
  'My employer hasn\'t paid salary for 2 months. What can I do?',
  'What is the process for filing a consumer complaint?',
  'Explain the bail provisions under CrPC.',
  'What is dowry prohibition law in India?',
];

const QUICK_PROMPTS_HI = [
  'मकान मालिक सिक्योरिटी डिपॉजिट नहीं लौटा रहा — मेरे क्या अधिकार हैं?',
  'RTI आवेदन कैसे दाखिल करें?',
  'मेरे मालिक ने 2 महीने से वेतन नहीं दिया — क्या करूं?',
  'उपभोक्ता शिकायत दर्ज करने की प्रक्रिया क्या है?',
  'CrPC के तहत जमानत के प्रावधान समझाएं।',
  'भारत में दहेज निषेध कानून क्या है?',
];

export default function ChatPage() {
  const { lang, t, translateToEnglish } = useLanguage();
  const QUICK_PROMPTS = lang === 'hi' ? QUICK_PROMPTS_HI : QUICK_PROMPTS_EN;
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<(() => void) | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // ── TTS state ─────────────────────────────────────────────────
  const [voiceMode, setVoiceMode] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const uttRef = useRef<SpeechSynthesisUtterance | null>(null);

  const hasTTS = typeof window !== 'undefined' && 'speechSynthesis' in window;

  /** Speak `text` and track it against `msgId`. Cancels any current speech first. */
  const speakText = useCallback((text: string, msgId: string) => {
    if (!hasTTS) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang  = lang === 'hi' ? 'hi-IN' : 'en-IN';
    utt.rate  = 0.92;
    utt.pitch = 1;
    utt.onend   = () => setSpeakingMsgId(null);
    utt.onerror = () => setSpeakingMsgId(null);
    uttRef.current = utt;
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utt);
  }, [lang, hasTTS]);

  /** Toggle: if already speaking this message, stop; otherwise start. */
  const handleToggleSpeak = useCallback((content: string, msgId: string) => {
    if (!hasTTS) return;
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
    } else {
      speakText(content, msgId);
    }
  }, [speakingMsgId, speakText, hasTTS]);

  // Stop speech when unmounting
  useEffect(() => {
    return () => { if (hasTTS) window.speechSynthesis.cancel(); };
  }, [hasTTS]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback((text: string) => {
    if (!text.trim() || streaming) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text.trim(),
      citations: [],
    };
    const aiId = crypto.randomUUID();
    const aiMsg: Message = { id: aiId, role: 'ai', content: '', citations: [] };

    setMessages((prev) => {
      const next = [...prev, userMsg, aiMsg];

      const history = prev
        .filter((m) => m.content.trim().length > 0)
        .map((m) => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.content }));

      // Translate Hindi input to English so the RAG/Cerebras backend understands it,
      // then add a language instruction so it replies in the user's language.
      const langInstruction = lang === 'hi'
        ? '\n\n[Please respond in Hindi (Devanagari script).]'
        : '';

      translateToEnglish(text.trim()).then((englishText) => {
        // Accumulate full AI response so we can speak it once streaming finishes
        let fullAiResponse = '';

        abortRef.current = streamChat(
          englishText + langInstruction,
          (chunk) => {
            fullAiResponse += chunk;
            setMessages((msgs) =>
              msgs.map((m) => (m.id === aiId ? { ...m, content: m.content + chunk } : m)),
            );
          },
          (citations) => {
            setMessages((msgs) =>
              msgs.map((m) => (m.id === aiId ? { ...m, citations } : m)),
            );
          },
          () => {
            setStreaming(false);
            // Auto-speak completed response when Voice Mode is on
            if (voiceMode && fullAiResponse.trim()) {
              speakText(fullAiResponse.trim(), aiId);
            }
          },
          (err) => {
            setMessages((msgs) =>
              msgs.map((m) =>
                m.id === aiId
                  ? { ...m, content: `⚠️ Something went wrong: ${err}. Please try again.` }
                  : m,
              ),
            );
            setStreaming(false);
          },
          history,
        );
      });

      return next;
    });

    setInput('');
    setStreaming(true);
  }, [streaming, lang, translateToEnglish, voiceMode, speakText]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleStop = () => {
    abortRef.current?.();
    setStreaming(false);
    // Also stop any TTS that started from the previous auto-speak
    if (hasTTS) window.speechSynthesis.cancel();
    setSpeakingMsgId(null);
  };

  return (
    <div className="lx-page" style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <LexAidNavbar />
      {/* Wave animation for TTS bars */}
      <style>{`
        @keyframes lx-wave {
          0%, 100% { transform: scaleY(0.4); }
          50%       { transform: scaleY(1.2); }
        }
      `}</style>

      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {/* Sidebar */}
        <aside style={{
          width: 260,
          flexShrink: 0,
          borderRight: '1px solid var(--lx-border)',
          padding: '20px 16px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }} className="hidden md:flex">
          <div style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--lx-text-subtle)',
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
            marginBottom: 4,
          }}>
            Quick Prompts
          </div>
          {QUICK_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              disabled={streaming}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--lx-border)',
                background: 'rgba(255,255,255,0.02)',
                color: 'var(--lx-text-muted)',
                fontSize: 12,
                cursor: 'pointer',
                lineHeight: 1.5,
                transition: 'border-color 0.2s, background 0.2s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--lx-primary)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--lx-border)'; }}
            >
              {p}
            </button>
          ))}

          <div style={{ marginTop: 'auto', padding: '12px 0 0' }}>
            <div className="lx-sdg" style={{ fontSize: 11 }}>
              <span>📚</span>
              <span>Answers cite IPC, RTI, CrPC, TPA, HMA, CPA</span>
            </div>
          </div>
        </aside>

        {/* Main chat */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {/* Messages */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '24px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}>
            {messages.length === 0 && (
              <div className="lx-empty" style={{ minHeight: 300 }}>
                <div style={{ fontSize: 48 }}>⚖️</div>
                <h2 style={{ color: 'var(--lx-text)', fontSize: 20, fontWeight: 700, margin: 0 }}>
                  {lang === 'hi' ? 'भारतीय कानून के बारे में कुछ भी पूछें' : 'Ask me anything about Indian law'}
                </h2>
                <p style={{ maxWidth: 400, fontSize: 14, lineHeight: 1.65 }}>
                  {lang === 'hi'
                    ? 'मैं IPC, RTI Act, CrPC, Transfer of Property Act, Hindu Marriage Act और Consumer Protection Act पर आधारित हूं।'
                    : 'I\'m grounded in the IPC, RTI Act, CrPC, Transfer of Property Act, Hindu Marriage Act, and Consumer Protection Act.'}
                </p>
                {/* Mobile quick prompts */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 }} className="md:hidden">
                  {QUICK_PROMPTS.slice(0, 3).map((p) => (
                    <button
                      key={p}
                      onClick={() => sendMessage(p)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 20,
                        border: '1px solid var(--lx-border)',
                        background: 'transparent',
                        color: 'var(--lx-text-muted)',
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      {p.slice(0, 36)}…
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <ChatMessage
                key={msg.id}
                role={msg.role}
                content={msg.content}
                isStreaming={streaming && msg.role === 'ai' && msg.id === messages[messages.length - 1]?.id}
                citations={msg.citations}
                isSpeaking={speakingMsgId === msg.id}
                onToggleSpeak={hasTTS ? (content) => handleToggleSpeak(content, msg.id) : undefined}
              />
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Input area */}
          <div style={{
            padding: '12px 20px 16px',
            borderTop: '1px solid var(--lx-border)',
            display: 'flex',
            gap: 10,
            alignItems: 'flex-end',
            background: 'var(--lx-surface)',
          }}>
            <textarea
              ref={inputRef}
              className="lx-input"
              rows={2}
              placeholder={`${t('chat.placeholder')} (Enter to send, Shift+Enter for newline)`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={streaming}
              style={{ flex: 1, minHeight: 44, maxHeight: 120, resize: 'none' }}
            />

            {/* Voice input mic */}
            <VoiceMicButton
              onTranscript={(txt) => setInput((prev) => prev + (prev.trim() ? ' ' : '') + txt)}
              disabled={streaming}
            />

            {/* Voice Mode toggle — auto-reads AI replies aloud */}
            {hasTTS && (
              <button
                type="button"
                onClick={() => {
                  const next = !voiceMode;
                  setVoiceMode(next);
                  if (!next) { window.speechSynthesis.cancel(); setSpeakingMsgId(null); }
                }}
                title={voiceMode ? t('voice.voiceModeOff') : t('voice.voiceMode')}
                aria-label={voiceMode ? t('voice.voiceModeOff') : t('voice.voiceMode')}
                style={{
                  width: 38, height: 38, borderRadius: '50%',
                  border: `1.5px solid ${voiceMode ? 'var(--lx-primary)' : 'var(--lx-border)'}`,
                  background: voiceMode ? 'rgba(99,102,241,0.14)' : 'transparent',
                  color: voiceMode ? 'var(--lx-primary)' : 'var(--lx-text-subtle)',
                  cursor: 'pointer', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.2s',
                }}
              >
                {/* Speaker-wave icon */}
                <svg width="17" height="17" viewBox="0 0 24 24" fill={voiceMode ? 'currentColor' : 'none'} stroke={voiceMode ? 'none' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {voiceMode ? (
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM18.5 12c0-2.77-1.63-5.16-4-6.24v12.48c2.37-1.08 4-3.47 4-6.24z"/>
                  ) : (
                    <>
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                    </>
                  )}
                </svg>
              </button>
            )}

            {streaming ? (
              <button className="lx-btn lx-btn-danger" onClick={handleStop} style={{ alignSelf: 'flex-end', height: 44 }}>
                ⏹ Stop
              </button>
            ) : (
              <button
                className="lx-btn lx-btn-primary"
                onClick={() => sendMessage(input)}
                disabled={!input.trim()}
                style={{ alignSelf: 'flex-end', height: 44 }}
              >
                {t('chat.send')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
