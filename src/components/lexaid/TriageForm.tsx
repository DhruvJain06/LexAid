import { useState } from 'react';
import type { TriageResult } from '@/lib/lexaid-api';
import { runTriage } from '@/lib/lexaid-api';
import { useLanguage } from '@/contexts/LanguageContext';
import VoiceMicButton from '@/components/lexaid/VoiceMicButton';
import DocumentUploadPanel from '@/components/lexaid/DocumentUploadPanel';

interface TriageFormProps {
  onResult: (result: TriageResult, description: string) => void;
}

export default function TriageForm({ onResult }: TriageFormProps) {
  const { t, translateToEnglish, translateFromEnglish } = useLanguage();
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Append voice transcript to existing description
  const handleVoiceTranscript = (transcript: string) => {
    setDescription((prev) => {
      const sep = prev.trim() ? ' ' : '';
      return prev + sep + transcript;
    });
  };

  // Append OCR-extracted document text
  const handleDocExtracted = (text: string) => {
    setDescription((prev) => {
      const sep = prev.trim() ? '\n\n[Document text]\n' : '[Document text]\n';
      return prev + sep + text;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 20) {
      setError(t('triage.minChars'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      // Translate to English if user wrote in Hindi so the triage classifier runs on English text
      const englishText = await translateToEnglish(trimmed);
      const result = await runTriage(englishText);
      // Translate AI summary back to user's language
      const localSummary = await translateFromEnglish(result.summary);
      onResult({ ...result, summary: localSummary }, trimmed);
    } catch (err: unknown) {
      setError((err as Error).message || 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        {/* Label row with mic button */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: 8 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--lx-text-muted)' }}>
            {t('triage.label')}
          </label>
          <VoiceMicButton onTranscript={handleVoiceTranscript} disabled={loading} />
        </div>

        <textarea
          className="lx-input"
          rows={6}
          placeholder={t('triage.placeholder')}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={loading}
        />
        <div style={{ fontSize: 11, color: 'var(--lx-text-subtle)', marginTop: 4, textAlign: 'right' }}>
          {description.length} characters
        </div>
      </div>

      {/* Document upload */}
      <DocumentUploadPanel onExtracted={handleDocExtracted} disabled={loading} />

      {error && <p style={{ margin: 0, fontSize: 12, color: 'var(--lx-danger)' }}>{error}</p>}

      <button
        type="submit"
        className="lx-btn lx-btn-primary"
        disabled={loading || description.trim().length < 20}
        style={{ width: '100%' }}
      >
        {loading ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
            <span>{t('triage.analyzing')}</span>
            <span className="lx-dots">
              <span className="lx-dot" />
              <span className="lx-dot" />
              <span className="lx-dot" />
            </span>
          </span>
        ) : t('triage.analyze')}
      </button>
    </form>
  );
}
