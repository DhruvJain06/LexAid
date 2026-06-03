/**
 * DocumentUploadPanel
 *
 * Allows the user to attach a PDF or image file when describing their case.
 * The file is read as base64 and sent to the `ocr-parse-image` Edge Function
 * (OCR.space). The extracted text is appended to the description via onExtracted.
 *
 * Supported: PDF, JPG, PNG, WEBP (<4 MB)
 */

import { useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useLanguage } from '@/contexts/LanguageContext';

interface DocumentUploadPanelProps {
  onExtracted: (text: string) => void;
  disabled?: boolean;
}

const _supa = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
);

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp';
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

type UploadState = 'idle' | 'extracting' | 'done' | 'error';

export default function DocumentUploadPanel({ onExtracted, disabled = false }: DocumentUploadPanelProps) {
  const { lang, t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [errMsg, setErrMsg] = useState('');
  const [dragging, setDragging] = useState(false);

  async function processFile(file: File) {
    if (file.size > MAX_BYTES) {
      setErrMsg('File too large — max 4 MB');
      return;
    }

    setFileName(file.name);
    setUploadState('extracting');
    setErrMsg('');

    try {
      const base64 = await fileToBase64(file);
      // OCR language: if Hindi UI prefer Hindi+English, else English only
      const ocrLang = lang === 'hi' ? 'hin' : 'eng';

      const { data, error } = await _supa.functions.invoke('ocr-parse-image', {
        body: { base64Image: base64, language: ocrLang },
      });

      if (error) throw error;
      if (data?.IsErroredOnProcessing) {
        throw new Error(data.ParsedResults?.[0]?.ErrorMessage ?? 'OCR processing error');
      }

      const extracted: string = (data?.ParsedResults ?? [])
        .map((r: { ParsedText: string }) => r.ParsedText ?? '')
        .join('\n')
        .trim();

      if (!extracted) throw new Error('No readable text found in the document.');

      onExtracted(extracted);
      setUploadState('done');
    } catch (err) {
      console.error('OCR error:', err);
      setErrMsg((err as Error).message || t('doc.error'));
      setUploadState('error');
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  }

  function handleRemove() {
    setFileName('');
    setUploadState('idle');
    setErrMsg('');
  }

  // ── Compact "already extracted" chip ─────────────────────────────
  if (uploadState === 'done') {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '7px 12px', borderRadius: 8,
        background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)',
        fontSize: 12,
      }}>
        <span style={{ fontSize: 15 }}>📎</span>
        <span style={{ color: '#10b981', fontWeight: 600, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {t('doc.attached')}: {fileName}
        </span>
        <button
          type="button"
          onClick={handleRemove}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--lx-text-muted)', fontSize: 11, padding: '2px 6px',
            borderRadius: 4, flexShrink: 0,
          }}
        >
          {t('doc.remove')}
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Drop zone */}
      <div
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        style={{
          border: `1.5px dashed ${dragging ? 'var(--lx-primary)' : 'var(--lx-border)'}`,
          borderRadius: 10,
          padding: '12px 16px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          background: dragging ? 'rgba(99,102,241,0.05)' : 'rgba(255,255,255,0.02)',
          transition: 'all 0.18s',
          opacity: disabled ? 0.55 : 1,
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          style={{ display: 'none' }}
          onChange={handleFileChange}
          disabled={disabled}
        />

        {uploadState === 'extracting' ? (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={{ color: 'var(--lx-accent)', animation: 'spin 0.8s linear infinite', transformOrigin: 'center', flexShrink: 0 }}>
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2.5" strokeDasharray="40" strokeDashoffset="10" />
            </svg>
            <span style={{ fontSize: 13, color: 'var(--lx-text-muted)' }}>{t('doc.extracting')}</span>
          </>
        ) : uploadState === 'error' ? (
          <>
            <span style={{ fontSize: 17, flexShrink: 0 }}>⚠️</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: 12, color: 'var(--lx-danger)' }}>{errMsg || t('doc.error')}</span>
              <span style={{ fontSize: 11, color: 'var(--lx-text-subtle)', marginLeft: 8 }}>Click to retry</span>
            </div>
          </>
        ) : (
          <>
            {/* Upload icon */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--lx-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontSize: 13, color: 'var(--lx-text)', fontWeight: 600 }}>{t('doc.upload')}</span>
              <span style={{ fontSize: 11, color: 'var(--lx-text-subtle)', display: 'block', marginTop: 1 }}>
                {t('doc.hint')}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
