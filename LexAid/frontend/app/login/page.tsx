'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { login, register, saveSession } from '@/lib/api';

type Tab = 'login' | 'register';
type Role = 'client' | 'lawyer';

function getPasswordStrength(password: string): 0 | 1 | 2 | 3 {
  if (password.length === 0) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  return score as 0 | 1 | 2 | 3;
}

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Strong'];
const STRENGTH_CLASSES = ['', 'strength-weak', 'strength-fair', 'strength-strong'];
const STRENGTH_LABEL_CLASSES = ['', 'strength-label-weak', 'strength-label-fair', 'strength-label-strong'];
const STRENGTH_WIDTHS = ['0%', '33%', '66%', '100%'];

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('client');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) { setError('Email is required.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }

    setLoading(true);
    try {
      let result;
      if (tab === 'register') {
        result = await register(email.trim(), password, role);
      } else {
        result = await login(email.trim(), password);
      }
      saveSession(result.token, result.role, result.email);
      router.push(result.role === 'lawyer' ? '/dashboard' : '/chat');
    } catch (err: unknown) {
      setError((err as Error).message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-content">
      <Navbar />
      <div className="auth-page">
        <div className="glass-card auth-card">
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>⚖️</div>
            <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>
              <span className="gradient-text">LexAid</span>
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Free legal aid for every Indian citizen
            </p>
          </div>

          {/* Tabs */}
          <div className="auth-tabs">
            <button
              className={`auth-tab${tab === 'login' ? ' active' : ''}`}
              onClick={() => { setTab('login'); setError(''); }}
            >
              Login
            </button>
            <button
              className={`auth-tab${tab === 'register' ? ' active' : ''}`}
              onClick={() => { setTab('register'); setError(''); }}
            >
              Register
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {/* Email */}
            <div>
              <label className="input-label" htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={loading}
              />
            </div>

            {/* Password */}
            <div>
              <label className="input-label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                className="input"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                disabled={loading}
              />
              {/* Strength meter — only on register */}
              {tab === 'register' && password.length > 0 && (
                <>
                  <div className="password-strength">
                    <div
                      className={`password-strength-bar ${STRENGTH_CLASSES[strength]}`}
                      style={{ width: STRENGTH_WIDTHS[strength] }}
                    />
                  </div>
                  <div className={`password-strength-label ${STRENGTH_LABEL_CLASSES[strength]}`}>
                    {STRENGTH_LABELS[strength]}
                  </div>
                </>
              )}
            </div>

            {/* Role selector — only on register */}
            {tab === 'register' && (
              <div>
                <label className="input-label">I am a…</label>
                <div className="role-selector">
                  <button
                    type="button"
                    className={`role-option${role === 'client' ? ' selected' : ''}`}
                    onClick={() => setRole('client')}
                  >
                    <span className="role-option-icon">👤</span>
                    <span className="role-option-label">Citizen / Client</span>
                  </button>
                  <button
                    type="button"
                    className={`role-option${role === 'lawyer' ? ' selected' : ''}`}
                    onClick={() => setRole('lawyer')}
                  >
                    <span className="role-option-icon">👩‍⚖️</span>
                    <span className="role-option-label">Lawyer</span>
                  </button>
                </div>
              </div>
            )}

            {/* Error */}
            {error && <p className="error-message">{error}</p>}

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ marginTop: 4 }}
            >
              {loading
                ? tab === 'register' ? 'Creating Account…' : 'Logging in…'
                : tab === 'register' ? 'Create Free Account' : 'Login to LexAid'
              }
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-subtle)', marginTop: 20 }}>
            By using LexAid, you agree that this is legal information, not legal advice.
          </p>
        </div>
      </div>
    </div>
  );
}
