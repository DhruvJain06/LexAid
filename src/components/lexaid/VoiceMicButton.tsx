/**
 * VoiceMicButton
 *
 * Records voice input and fills a textarea.
 *
 * Strategy:
 *  1. Try browser Web Speech API (SpeechRecognition) — free, instant, no round-trip.
 *     Supports `lang: 'hi-IN'` for Hindi and `lang: 'en-IN'` for English.
 *  2. If Web Speech API is unavailable (Firefox, Safari), record via MediaRecorder,
 *     upload the WebM blob to Supabase Storage, then call the speech-to-text edge
 *     function (Whisper). This path costs money per call, so it's only the fallback.
 */

import { useState, useRef, useEffect } from 'react';
import { supabase } from '@/lib/lexaid-api';
import { useLanguage } from '@/contexts/LanguageContext';

interface VoiceMicButtonProps {
  onTranscript: (text: string) => void;
  /** Whether the parent is currently busy (disable mic while submitting) */
  disabled?: boolean;
  /** Optional size override */
  size?: number;
}

// ── Web Speech API types (not in TS lib yet) ──────────────────────
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition: new () => SpeechRecognitionInstance;
  }
  interface SpeechRecognitionInstance extends EventTarget {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    maxAlternatives: number;
    start(): void;
    stop(): void;
    onresult: ((ev: SpeechRecognitionResultEvent) => void) | null;
    onerror:  ((ev: SpeechRecognitionErrorEvt) => void) | null;
    onend:    (() => void) | null;
  }
  interface SpeechRecognitionResultEvent extends Event {
    readonly results: SpeechRecognitionResultList;
    readonly resultIndex: number;
  }
  interface SpeechRecognitionErrorEvt extends Event {
    readonly error: string;
  }
}

type MicState = 'idle' | 'listening' | 'processing' | 'error';

function hasSpeechRecognition(): boolean {
  return typeof window !== 'undefined' && (
    'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
  );
}

export default function VoiceMicButton({ onTranscript, disabled = false, size = 38 }: VoiceMicButtonProps) {
  const { lang, t } = useLanguage();
  const [state, setState] = useState<MicState>('idle');
  const [tooltip, setTooltip] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      mediaRecorderRef.current?.stop();
    };
  }, []);

  const speechLang = lang === 'hi' ? 'hi-IN' : 'en-IN';

  // ── Web Speech API path ─────────────────────────────────────────
  function startWebSpeech() {
    const SpeechRecognitionCtor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = speechLang;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onresult = (ev: SpeechRecognitionResultEvent) => {
      const transcript = ev.results[0]?.[0]?.transcript ?? '';
      if (transcript) onTranscript(transcript);
      setState('idle');
    };

    recognition.onerror = (ev: SpeechRecognitionErrorEvt) => {
      if (ev.error === 'no-speech') {
        setState('idle');
      } else {
        setState('error');
        setTooltip(ev.error);
        setTimeout(() => setState('idle'), 2500);
      }
    };

    recognition.onend = () => {
      if (state === 'listening') setState('idle');
    };

    recognition.start();
    setState('listening');
  }

  function stopWebSpeech() {
    recognitionRef.current?.stop();
    setState('idle');
  }

  // ── MediaRecorder + Whisper fallback ───────────────────────────
  async function startMediaRecorder() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setState('processing');
        try {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          // Upload to Supabase Storage (temp bucket) → get public URL → send to Whisper
          const fileName = `voice-${Date.now()}.webm`;
          const { data: uploadData, error: uploadErr } = await supabase.storage
            .from('voice-tmp')
            .upload(fileName, blob, { contentType: 'audio/webm', upsert: true });

          if (uploadErr) throw uploadErr;

          const { data: urlData } = supabase.storage.from('voice-tmp').getPublicUrl(uploadData.path);
          const fileUrl = urlData.publicUrl;

          const { data: sttData, error: sttErr } = await supabase.functions.invoke('speech-to-text', {
            body: { fileUrl, language: lang === 'hi' ? 'hindi' : 'english' },
          });
          if (sttErr) throw sttErr;
          const transcript: string = sttData?.text ?? '';
          if (transcript) onTranscript(transcript);

          // Clean up storage
          await supabase.storage.from('voice-tmp').remove([uploadData.path]);
        } catch (err) {
          console.error('Whisper transcription error:', err);
          setState('error');
          setTooltip('Transcription failed');
          setTimeout(() => setState('idle'), 2500);
          return;
        }
        setState('idle');
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setState('listening');
    } catch {
      setState('error');
      setTooltip(t('voice.notSupported'));
      setTimeout(() => setState('idle'), 3000);
    }
  }

  function stopMediaRecorder() {
    mediaRecorderRef.current?.stop();
  }

  // ── Main toggle ─────────────────────────────────────────────────
  function handleClick() {
    if (disabled || state === 'processing') return;

    if (state === 'listening') {
      hasSpeechRecognition() ? stopWebSpeech() : stopMediaRecorder();
      return;
    }

    if (hasSpeechRecognition()) {
      startWebSpeech();
    } else {
      startMediaRecorder();
    }
  }

  // ── Styles ───────────────────────────────────────────────────────
  const isListening  = state === 'listening';
  const isProcessing = state === 'processing';
  const isError      = state === 'error';

  const btnColor = isError
    ? 'var(--lx-danger)'
    : isListening
    ? '#10b981'
    : isProcessing
    ? 'var(--lx-accent)'
    : 'var(--lx-text-muted)';

  const btnBg = isListening
    ? 'rgba(16,185,129,0.12)'
    : isProcessing
    ? 'rgba(99,102,241,0.10)'
    : 'transparent';

  const pulseStyle: React.CSSProperties = isListening
    ? { animation: 'lx-mic-pulse 1.2s ease-in-out infinite' }
    : {};

  const title = isProcessing
    ? t('voice.processing')
    : isListening
    ? t('voice.stopVoice')
    : isError
    ? (tooltip || t('voice.notSupported'))
    : t('voice.startVoice');

  return (
    <>
      <style>{`
        @keyframes lx-mic-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.18); opacity: 0.85; }
        }
      `}</style>
      <button
        type="button"
        title={title}
        aria-label={title}
        onClick={handleClick}
        disabled={disabled || isProcessing}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          border: `1.5px solid ${isListening ? '#10b981' : isError ? 'var(--lx-danger)' : 'var(--lx-border)'}`,
          background: btnBg,
          color: btnColor,
          cursor: disabled || isProcessing ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          transition: 'all 0.2s',
          padding: 0,
          ...pulseStyle,
        }}
      >
        {isProcessing ? (
          // Spinner
          <svg width={size * 0.45} height={size * 0.45} viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" strokeDasharray="40" strokeDashoffset="10" style={{ animation: 'spin 0.8s linear infinite', transformOrigin: 'center' }} />
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </svg>
        ) : isListening ? (
          // Stop square
          <svg width={size * 0.38} height={size * 0.38} viewBox="0 0 24 24" fill="currentColor">
            <rect x="4" y="4" width="16" height="16" rx="2" />
          </svg>
        ) : (
          // Mic icon
          <svg width={size * 0.44} height={size * 0.44} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <line x1="12" y1="19" x2="12" y2="22" />
            <line x1="8" y1="22" x2="16" y2="22" />
          </svg>
        )}
      </button>

      {/* Listening status chip */}
      {isListening && (
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 5,
          fontSize: 11, color: '#10b981', fontWeight: 600,
          background: 'rgba(16,185,129,0.08)', padding: '3px 8px', borderRadius: 20,
          border: '1px solid rgba(16,185,129,0.25)',
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'lx-mic-pulse 1.2s ease-in-out infinite' }} />
          {t('voice.listening')}
        </span>
      )}
    </>
  );
}
