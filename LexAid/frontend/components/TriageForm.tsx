'use client';

import { useState } from 'react';
import type { TriageResult } from '@/lib/api';
import { runTriage } from '@/lib/api';

interface TriageFormProps {
  onResult: (result: TriageResult) => void;
}

const DOMAIN_COLORS: Record<string, string> = {
  'Criminal Law': 'badge-criminal',
  'Property Law': 'badge-property',
  'Family Law': 'badge-family',
  'Consumer Law': 'badge-consumer',
  RTI: 'badge-rti',
};

export default function TriageForm({ onResult }: TriageFormProps) {
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || description.trim().length < 20) {
      setError('Please describe your legal problem in at least 20 characters.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await runTriage(description.trim());
      onResult(result);
    } catch (err: unknown) {
      setError((err as Error).message || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <label className="input-label" htmlFor="problem-desc">
          Describe your legal situation in detail
        </label>
        <textarea
          id="problem-desc"
          className="input textarea"
          rows={6}
          placeholder="e.g. My landlord is refusing to return my security deposit of ₹50,000 even though I vacated the property 45 days ago after giving proper notice. What are my rights and what can I do?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={loading}
        />
        <div
          style={{ fontSize: 12, color: 'var(--text-subtle)', marginTop: 4, textAlign: 'right' }}
        >
          {description.length} characters
        </div>
      </div>

      {error && <p className="error-message">{error}</p>}

      <button
        type="submit"
        className="btn btn-primary"
        disabled={loading || description.trim().length < 20}
      >
        {loading ? (
          <>
            <span>Analyzing your case</span>
            <span className="loading-dots" style={{ marginLeft: 8 }}>
              <span className="loading-dot" />
              <span className="loading-dot" />
              <span className="loading-dot" />
            </span>
          </>
        ) : (
          '🔍 Analyze My Case'
        )}
      </button>
    </form>
  );
}

export { DOMAIN_COLORS };
