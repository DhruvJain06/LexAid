import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import { login, register, setSession } from '@/lib/lexaid-api';

type Tab = 'login' | 'register';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Honour ?tab=register and ?next=/some/path from auth redirects
  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const nextPath   = searchParams.get('next') ?? '/';

  const [tab, setTab] = useState<Tab>(initialTab);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regRole, setRegRole] = useState<'citizen' | 'lawyer'>('citizen');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const pwStrength = (pw: string) => {
    if (pw.length === 0) return 0;
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  };
  const strength = pwStrength(regPassword);
  const strengthColor = ['', '#ef4444', '#f59e0b', '#f59e0b', '#10b981'][strength];
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength];

  const afterAuthRedirect = (role: string, isRegister = false) => {
    // If there's an explicit ?next param, always honour it;
    // otherwise lawyers go to dashboard, all clients (new or returning) go to /chat.
    if (nextPath && nextPath !== '/') return nextPath;
    if (role === 'lawyer') return '/dashboard';
    return '/chat';
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!loginEmail || !loginPassword) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    try {
      const res = await login(loginEmail, loginPassword);
      setSession(res.access_token, res.user);
      setSuccess('Login successful! Redirecting…');
      setTimeout(() => navigate(afterAuthRedirect(res.user.role)), 800);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!regEmail || !regPassword || !regName) { setError('Please fill in all fields.'); return; }
    if (regPassword.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setLoading(true);
    try {
      const res = await register(regEmail, regPassword, regName, regRole);
      setSession(res.access_token, res.user);
      setSuccess('Account created! Redirecting…');
      setTimeout(() => navigate(afterAuthRedirect(res.user.role, true)), 800);
    } catch (err: unknown) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div style={{
        minHeight: 'calc(100vh - 64px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 16px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Blobs */}
        <div className="lx-blob" style={{ width: 350, height: 350, top: -80, left: -80, background: 'rgba(109,95,245,0.15)' }} />
        <div className="lx-blob" style={{ width: 300, height: 300, bottom: -60, right: -60, background: 'rgba(245,158,11,0.1)' }} />

        <div className="lx-card" style={{ width: '100%', maxWidth: 440, padding: '32px 28px', position: 'relative', zIndex: 1 }}>
          {/* Logo */}
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontSize: 32, marginBottom: 6 }}>⚖️</div>
            <h1 className="lx-gradient-text" style={{ fontSize: 22, fontWeight: 800 }}>LexAid</h1>
            <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', marginTop: 4 }}>
              Your AI Legal Aid Platform
            </p>
          </div>

          {/* Context hint when redirected from consult flow */}
          {nextPath.startsWith('/consult') && (
            <div style={{
              padding: '10px 14px',
              background: 'rgba(109,95,245,0.1)',
              border: '1px solid rgba(109,95,245,0.25)',
              borderRadius: 8,
              marginBottom: 16,
              fontSize: 12,
              color: '#a89cf7',
              textAlign: 'center',
            }}>
              🔐 A free account is required to access consultations
            </div>
          )}

          {/* Tabs */}
          <div style={{
            display: 'flex',
            background: 'rgba(255,255,255,0.04)',
            borderRadius: 10,
            padding: 4,
            marginBottom: 24,
          }}>
            {(['login', 'register'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setError(''); setSuccess(''); }}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: 8,
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 13,
                  background: tab === t ? 'var(--lx-primary)' : 'transparent',
                  color: tab === t ? '#fff' : 'var(--lx-text-muted)',
                  transition: 'all 0.2s',
                }}
              >
                {t === 'login' ? '🔑 Login' : '✨ Register'}
              </button>
            ))}
          </div>

          {error && (
            <div style={{ padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, marginBottom: 16, fontSize: 13, color: '#fca5a5' }}>
              {error}
            </div>
          )}
          {success && (
            <div style={{ padding: '10px 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 8, marginBottom: 16, fontSize: 13, color: '#6ee7b7' }}>
              {success}
            </div>
          )}

          {/* Login form */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--lx-text-muted)', display: 'block', marginBottom: 6 }}>
                  Email Address
                </label>
                <input
                  type="email"
                  className="lx-input"
                  placeholder="you@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--lx-text-muted)', display: 'block', marginBottom: 6 }}>
                  Password
                </label>
                <input
                  type="password"
                  className="lx-input"
                  placeholder="Your password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
              <button type="submit" className="lx-btn lx-btn-primary" disabled={loading} style={{ width: '100%', marginTop: 4 }}>
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                    <span>Signing in</span>
                    <span className="lx-dots"><span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" /></span>
                  </span>
                ) : '🔑 Sign In'}
              </button>
            </form>
          )}

          {/* Register form */}
          {tab === 'register' && (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--lx-text-muted)', display: 'block', marginBottom: 6 }}>
                  Full Name
                </label>
                <input
                  className="lx-input"
                  placeholder="Rahul Sharma"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--lx-text-muted)', display: 'block', marginBottom: 6 }}>
                  Email Address
                </label>
                <input
                  type="email"
                  className="lx-input"
                  placeholder="you@example.com"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--lx-text-muted)', display: 'block', marginBottom: 6 }}>
                  Password
                </label>
                <input
                  type="password"
                  className="lx-input"
                  placeholder="At least 8 characters"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  autoComplete="new-password"
                />
                {regPassword.length > 0 && (
                  <div style={{ marginTop: 6 }}>
                    <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${strength * 25}%`, background: strengthColor, transition: 'width 0.3s, background 0.3s', borderRadius: 2 }} />
                    </div>
                    <div style={{ fontSize: 11, color: strengthColor, marginTop: 3 }}>{strengthLabel}</div>
                  </div>
                )}
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--lx-text-muted)', display: 'block', marginBottom: 8 }}>
                  I am a…
                </label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {(['citizen', 'lawyer'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRegRole(r)}
                      style={{
                        flex: 1,
                        padding: '10px 8px',
                        borderRadius: 10,
                        border: `1px solid ${regRole === r ? 'var(--lx-primary)' : 'var(--lx-border)'}`,
                        background: regRole === r ? 'rgba(109,95,245,0.12)' : 'rgba(255,255,255,0.03)',
                        color: regRole === r ? '#a89cf7' : 'var(--lx-text-muted)',
                        cursor: 'pointer',
                        fontWeight: 600,
                        fontSize: 13,
                        transition: 'all 0.2s',
                      }}
                    >
                      {r === 'citizen' ? '👤 Citizen' : '👩‍⚖️ Lawyer'}
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className="lx-btn lx-btn-accent" disabled={loading} style={{ width: '100%', marginTop: 4 }}>
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                    <span>Creating account</span>
                    <span className="lx-dots"><span className="lx-dot" /><span className="lx-dot" /><span className="lx-dot" /></span>
                  </span>
                ) : '✨ Create Account'}
              </button>
            </form>
          )}

          <p style={{ fontSize: 11, color: 'var(--lx-text-subtle)', textAlign: 'center', marginTop: 20, lineHeight: 1.5 }}>
            By continuing you agree to our terms. LexAid does not provide legal advice.
          </p>
        </div>
      </div>
    </div>
  );
}

