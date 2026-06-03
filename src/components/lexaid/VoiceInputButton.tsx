/**
 * VoiceInputButton
 *
 * Hold-or-click mic recording → upload to Supabase Storage → Whisper transcription.
 *
 * States:
 *   idle       → click to start recording
 *   recording  → pulsing red mic, click again to stop
 *   uploading  → upload audio blob to voice-recordings bucket
 *   transcribing → Whisper edge function call in progress
 *   done/error → brief flash, then reset to idle
 *
 * On success  → calls onTranscribed(text) so parent can fill the input.
 * On failure  → calls onError(message).
 */

import { useRef, useState } from 'react';
import { supabase } from '@/lib/lexaid-api';

interface VoiceInputButtonProps {
  onTranscribed: (text: string) => void;
  onError?: (msg: string) => void;
  disabled?: boolean;
}

type RecState = 'idle' | 'recording' | 'uploading' | 'transcribing' | 'done' | 'error';

/** Pick the best supported audio mime type for MediaRecorder */
function bestMime(): string {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg', 'audio/mp4'];
  for (const t of types) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return '';
}

/** Map browser mime to a file extension Whisper accepts */
function mimeToExt(mime: string): string {
  if (mime.startsWith('audio/webm')) return 'webm';
  if (mime.startsWith('audio/ogg'))  return 'ogg';
  if (mime.startsWith('audio/mp4'))  return 'mp4';
  if (mime.startsWith('audio/wav'))  return 'wav';
  return 'webm';
}

export default function VoiceInputButton({ onTranscribed, onError, disabled }: VoiceInputButtonProps) {
  const [state, setState] = useState<RecState>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const recorderRef  = useRef<MediaRecorder | null>(null);
  const chunksRef    = useRef<BlobPart[]>([]);
  const streamRef    = useRef<MediaStream | null>(null);

  const isActive = state === 'recording';
  const isBusy   = state === 'uploading' || state === 'transcribing';

  const fail = (msg: string) => {
    setErrorMsg(msg);
    setState('error');
    onError?.(msg);
    setTimeout(() => setState('idle'), 3000);
  };

  const startRecording = async () => {
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;
      const mime = bestMime();
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const actualMime = recorder.mimeType || mime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        if (blob.size < 1000) { fail('Recording too short — please try again.'); return; }

        await transcribeBlob(blob, actualMime);
      };

      recorder.start(250); // collect chunks every 250 ms
      setState('recording');
    } catch (e) {
      fail(`Mic access denied: ${(e as Error).message}`);
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
      setState('uploading');
    }
  };

  const transcribeBlob = async (blob: Blob, mime: string) => {
    try {
      // 1. Upload blob to voice-recordings bucket to get a public URL
      setState('uploading');
      const ext  = mimeToExt(mime);
      const path = `tmp/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from('voice-recordings')
        .upload(path, blob, { contentType: mime, upsert: false });
      if (uploadErr) throw uploadErr;

      const { data: urlData } = supabase.storage.from('voice-recordings').getPublicUrl(uploadData.path);
      const publicUrl = urlData.publicUrl;

      // 2. Call the Whisper edge function with the public URL
      setState('transcribing');
      const { data, error: fnErr } = await supabase.functions.invoke('speech-to-text', {
        body: {
          fileUrl: publicUrl,
          // Language is auto-detected — supports Hindi, English, mixed
        },
      });

      if (fnErr) {
        const msg = await fnErr?.context?.text?.() ?? fnErr.message;
        throw new Error(msg);
      }

      const text: string = (data?.text ?? '').trim();
      if (!text) { fail('No speech detected — please try again.'); return; }

      // 3. Return transcription to parent
      onTranscribed(text);
      setState('done');
      setTimeout(() => setState('idle'), 1200);
    } catch (e) {
      fail(`Transcription failed: ${(e as Error).message}`);
    }
  };

  const handleClick = () => {
    if (disabled || isBusy) return;
    if (state === 'idle' || state === 'done' || state === 'error') startRecording();
    else if (state === 'recording') stopRecording();
  };

  // ── Visual states ────────────────────────────────────────────────
  const title =
    state === 'idle'          ? 'Click to start voice input' :
    state === 'recording'     ? 'Recording… click to stop & transcribe' :
    state === 'uploading'     ? 'Uploading audio…' :
    state === 'transcribing'  ? 'Transcribing with Whisper…' :
    state === 'done'          ? 'Transcribed ✓' :
    errorMsg || 'Error';

  const bgColor =
    state === 'recording'    ? 'rgba(239,68,68,0.18)' :
    state === 'done'         ? 'rgba(16,185,129,0.18)' :
    state === 'error'        ? 'rgba(239,68,68,0.12)' :
    'transparent';

  const borderColor =
    state === 'recording'   ? 'rgba(239,68,68,0.7)' :
    state === 'done'        ? 'rgba(16,185,129,0.7)' :
    state === 'error'       ? 'rgba(239,68,68,0.5)' :
    'var(--lx-border)';

  const iconColor =
    state === 'recording'   ? '#f87171' :
    state === 'done'        ? '#10b981' :
    state === 'error'       ? '#f87171' :
    'var(--lx-text-muted)';

  return (
    <div style={{ position: 'relative', display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || isBusy}
        title={title}
        aria-label={title}
        style={{
          width: 44, height: 44,
          borderRadius: 10,
          border: `1.5px solid ${borderColor}`,
          background: bgColor,
          cursor: (disabled || isBusy) ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0, transition: 'all 0.2s',
          opacity: disabled ? 0.4 : 1,
        }}
      >
        {/* Mic icon */}
        {!isBusy && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
            style={{ color: iconColor, transition: 'color 0.2s' }}
          >
            <rect x="9" y="2" width="6" height="11" rx="3"
              fill={isActive ? '#f87171' : 'currentColor'} />
            <path d="M5 10a7 7 0 0 0 14 0" stroke={isActive ? '#f87171' : 'currentColor'}
              strokeWidth="2" strokeLinecap="round" />
            <line x1="12" y1="17" x2="12" y2="21" stroke={isActive ? '#f87171' : 'currentColor'}
              strokeWidth="2" strokeLinecap="round" />
            <line x1="9" y1="21" x2="15" y2="21" stroke={isActive ? '#f87171' : 'currentColor'}
              strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}

        {/* Spinner for upload / transcribe */}
        {isBusy && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
            style={{ animation: 'lx-spin 0.9s linear infinite', color: 'var(--lx-primary)' }}
          >
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"
              strokeDasharray="40 20" strokeLinecap="round" />
          </svg>
        )}

        {/* Recording pulse ring */}
        {isActive && (
          <span style={{
            position: 'absolute', inset: -4,
            borderRadius: 14,
            border: '2px solid rgba(239,68,68,0.5)',
            animation: 'lx-mic-pulse 1.1s ease-in-out infinite',
            pointerEvents: 'none',
          }} />
        )}
      </button>

      {/* State label below button */}
      <span style={{
        fontSize: 9, fontWeight: 700, letterSpacing: '0.04em',
        textTransform: 'uppercase',
        color: state === 'recording' ? '#f87171' : state === 'done' ? '#10b981' : 'var(--lx-text-subtle)',
        whiteSpace: 'nowrap',
      }}>
        {state === 'recording'    && 'Rec…'}
        {state === 'uploading'    && 'Upload'}
        {state === 'transcribing' && 'AI…'}
        {state === 'done'         && 'Done'}
        {state === 'error'        && 'Err'}
      </span>
    </div>
  );
}
