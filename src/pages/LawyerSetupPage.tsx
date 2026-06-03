import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import { getSession } from '@/lib/lexaid-api';
import { saveLawyerProfile } from '@/lib/lexaid-api';

const SPECIALIZATIONS = [
  'Criminal Law', 'Property Law', 'Family Law', 'Consumer Law',
  'RTI', 'Labour Law', 'Cyber Law', 'Constitutional Law',
  'Corporate Law', 'Tax Law', 'Immigration Law', 'Environmental Law',
];

const COURTS = ['District Court', 'Sessions Court', 'High Court', 'Supreme Court', 'Tribunal'];
const STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh',
];
const LANGUAGES = ['English','Hindi','Bengali','Telugu','Marathi','Tamil','Urdu','Gujarati','Kannada','Malayalam','Punjabi','Odia'];

interface FormData {
  full_name: string;
  email: string;
  specialization: string;
  secondary_specs: string[];
  experience_years: string;
  bar_council_id: string;
  bar_council_state: string;
  bio: string;
  languages: string[];
  court_practice: string[];
  fee_per_hour: string;
  terms_accepted: boolean;
}

const INIT: FormData = {
  full_name: '', email: '', specialization: '', secondary_specs: [],
  experience_years: '', bar_council_id: '', bar_council_state: '',
  bio: '', languages: ['English', 'Hindi'], court_practice: [],
  fee_per_hour: '1000', terms_accepted: false,
};

export default function LawyerSetupPage() {
  const navigate = useNavigate();
  const session = getSession();
  const [form, setForm] = useState<FormData>({ ...INIT, full_name: '', email: session?.email ?? '' });
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof FormData, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const toggleArr = (k: 'secondary_specs' | 'languages' | 'court_practice', val: string) => {
    setForm((f) => {
      const arr = f[k] as string[];
      return { ...f, [k]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] };
    });
  };

  const validateStep = () => {
    if (step === 1) {
      if (!form.full_name.trim()) return 'Full name is required.';
      if (!form.email.trim()) return 'Email is required.';
      if (!form.bar_council_id.trim()) return 'Bar Council ID is required.';
      if (!form.bar_council_state) return 'Bar Council state is required.';
    }
    if (step === 2) {
      if (!form.specialization) return 'Primary specialization is required.';
      if (!form.experience_years || isNaN(Number(form.experience_years))) return 'Valid years of experience required.';
      if (form.court_practice.length === 0) return 'Select at least one court.';
    }
    if (step === 3) {
      if (form.bio.trim().length < 50) return 'Bio must be at least 50 characters.';
      if (!form.terms_accepted) return 'You must accept the platform terms to proceed.';
    }
    return '';
  };

  const next = () => {
    const err = validateStep();
    if (err) { setError(err); return; }
    setError('');
    setStep((s) => s + 1);
  };

  const back = () => { setError(''); setStep((s) => s - 1); };

  const submit = async () => {
    const err = validateStep();
    if (err) { setError(err); return; }
    if (!session.token) { setError('Please sign in first.'); return; }
    setSaving(true);
    setError('');
    try {
      await saveLawyerProfile({
        user_id: session.userId ?? 0,
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        specialization: form.specialization,
        secondary_specs: form.secondary_specs,
        experience_years: Number(form.experience_years),
        bar_council_id: form.bar_council_id.trim(),
        bar_council_state: form.bar_council_state,
        bio: form.bio.trim(),
        languages: form.languages,
        court_practice: form.court_practice,
        fee_per_hour: Number(form.fee_per_hour) || 1000,
        is_profile_complete: true,
        profile_photo_url: '',
        terms_accepted: form.terms_accepted,
        terms_accepted_at: new Date().toISOString(),
      });
      navigate('/dashboard');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 14px', borderRadius: 10,
    border: '1px solid var(--lx-border)', background: 'var(--lx-surface)',
    color: 'var(--lx-text)', fontSize: 14, outline: 'none',
    transition: 'border-color 0.2s',
  };
  const labelStyle: React.CSSProperties = {
    display: 'block', marginBottom: 6, fontSize: 13,
    fontWeight: 600, color: 'var(--lx-text-muted)',
  };
  const chipStyle = (active: boolean): React.CSSProperties => ({
    padding: '6px 14px', borderRadius: 20, fontSize: 13, cursor: 'pointer',
    border: `1px solid ${active ? 'var(--lx-primary)' : 'var(--lx-border)'}`,
    background: active ? 'rgba(99,102,241,0.15)' : 'transparent',
    color: active ? 'var(--lx-primary)' : 'var(--lx-text-muted)',
    fontWeight: active ? 600 : 400, transition: 'all 0.15s',
  });

  return (
    <div className="lx-page">
      <LexAidNavbar />
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '40px 20px 80px' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>⚖️</div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--lx-text)', margin: 0 }}>
            Complete Your Lawyer Profile
          </h1>
          <p style={{ color: 'var(--lx-text-muted)', marginTop: 8, fontSize: 15 }}>
            This information helps clients find you. Step {step} of 3.
          </p>
        </div>

        {/* Progress */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 36 }}>
          {['Identity & Bar', 'Practice Details', 'Bio & Terms'].map((label, i) => (
            <div key={label} style={{ flex: 1 }}>
              <div style={{
                height: 4, borderRadius: 2, marginBottom: 6,
                background: step > i + 1 ? 'var(--lx-primary)' : step === i + 1 ? 'var(--lx-primary)' : 'var(--lx-border)',
                opacity: step === i + 1 ? 1 : step > i + 1 ? 0.7 : 0.35,
              }} />
              <div style={{ fontSize: 11, color: step >= i + 1 ? 'var(--lx-primary)' : 'var(--lx-text-subtle)', fontWeight: 600 }}>
                {label}
              </div>
            </div>
          ))}
        </div>

        <div className="lx-card" style={{ padding: 32 }}>
          {/* ── Step 1: Identity ── */}
          {step === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--lx-text)' }}>Identity &amp; Bar Registration</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelStyle}>Full Name *</label>
                  <input style={inputStyle} value={form.full_name} onChange={(e) => set('full_name', e.target.value)} placeholder="Adv. Priya Sharma" />
                </div>
                <div>
                  <label style={labelStyle}>Email *</label>
                  <input style={inputStyle} type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="lawyer@gmail.com" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelStyle}>Bar Council Enrollment No. *</label>
                  <input style={inputStyle} value={form.bar_council_id} onChange={(e) => set('bar_council_id', e.target.value)} placeholder="DL/1234/2015" />
                </div>
                <div>
                  <label style={labelStyle}>Bar Council State *</label>
                  <select style={inputStyle} value={form.bar_council_state} onChange={(e) => set('bar_council_state', e.target.value)}>
                    <option value="">Select state…</option>
                    {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 2: Practice ── */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--lx-text)' }}>Practice Details</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={labelStyle}>Primary Specialization *</label>
                  <select style={inputStyle} value={form.specialization} onChange={(e) => set('specialization', e.target.value)}>
                    <option value="">Select…</option>
                    {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Years of Experience *</label>
                  <input style={inputStyle} type="number" min={0} max={60} value={form.experience_years} onChange={(e) => set('experience_years', e.target.value)} placeholder="8" />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Additional Specializations</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {SPECIALIZATIONS.filter((s) => s !== form.specialization).map((s) => (
                    <button key={s} type="button" style={chipStyle(form.secondary_specs.includes(s))} onClick={() => toggleArr('secondary_specs', s)}>{s}</button>
                  ))}
                </div>
              </div>
              <div>
                <label style={labelStyle}>Courts Practiced In *</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {COURTS.map((c) => (
                    <button key={c} type="button" style={chipStyle(form.court_practice.includes(c))} onClick={() => toggleArr('court_practice', c)}>{c}</button>
                  ))}
                </div>
              </div>
              <div>
                <label style={labelStyle}>Languages</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {LANGUAGES.map((l) => (
                    <button key={l} type="button" style={chipStyle(form.languages.includes(l))} onClick={() => toggleArr('languages', l)}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <label style={labelStyle}>Consultation Fee (₹/hour)</label>
                <input style={inputStyle} type="number" min={100} value={form.fee_per_hour} onChange={(e) => set('fee_per_hour', e.target.value)} placeholder="1000" />
              </div>
            </div>
          )}

          {/* ── Step 3: Bio & Terms ── */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--lx-text)' }}>Bio &amp; Platform Agreement</h2>
              <div>
                <label style={labelStyle}>Professional Bio * (min. 50 characters)</label>
                <textarea
                  style={{ ...inputStyle, resize: 'vertical', minHeight: 120 }}
                  value={form.bio}
                  onChange={(e) => set('bio', e.target.value)}
                  placeholder="Describe your practice background, notable cases, and how you help clients…"
                />
                <div style={{ fontSize: 12, color: 'var(--lx-text-subtle)', marginTop: 4 }}>{form.bio.length} / 50 min</div>
              </div>

              {/* Terms box */}
              <div style={{
                padding: 20, borderRadius: 12,
                border: '1px solid var(--lx-border)',
                background: 'rgba(239,68,68,0.06)',
                fontSize: 13, lineHeight: 1.7, color: 'var(--lx-text-muted)',
              }}>
                <div style={{ fontWeight: 700, color: 'var(--lx-text)', marginBottom: 10, fontSize: 14 }}>
                  📜 Platform Agreement — Please Read Carefully
                </div>
                <p style={{ margin: 0 }}>By registering on LexAid, I agree that:</p>
                <ul style={{ margin: '10px 0 0 18px', paddingLeft: 0 }}>
                  <li>All consultations must be conducted <strong>exclusively on the LexAid platform</strong>.</li>
                  <li>I will <strong>not share personal contact details</strong> (phone, email, WhatsApp, etc.) with clients.</li>
                  <li>I will <strong>not solicit clients for off-platform engagement</strong> of any kind.</li>
                  <li>I acknowledge that <strong>the LexAid Guardian AI monitors all consultation messages</strong> in real time.</li>
                  <li>Any detected bypass attempt will result in <strong>immediate termination of the consultation</strong> and a compliance case being filed.</li>
                  <li>Repeated violations may result in <strong>permanent account suspension</strong>.</li>
                </ul>
              </div>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.terms_accepted}
                  onChange={(e) => set('terms_accepted', e.target.checked)}
                  style={{ marginTop: 3, width: 18, height: 18, accentColor: 'var(--lx-primary)', flexShrink: 0 }}
                />
                <span style={{ fontSize: 14, color: 'var(--lx-text)', lineHeight: 1.5 }}>
                  I have read and agree to the LexAid Platform Agreement and Code of Conduct. I understand that violations will be recorded and acted upon.
                </span>
              </label>
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{ marginTop: 16, padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.12)', color: '#f87171', fontSize: 13 }}>
              ⚠️ {error}
            </div>
          )}

          {/* Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28, gap: 12 }}>
            {step > 1 ? (
              <button className="lx-btn lx-btn-ghost" onClick={back} style={{ minWidth: 100 }}>← Back</button>
            ) : <div />}
            {step < 3 ? (
              <button className="lx-btn lx-btn-primary" onClick={next} style={{ minWidth: 140 }}>Continue →</button>
            ) : (
              <button className="lx-btn lx-btn-primary" onClick={submit} disabled={saving} style={{ minWidth: 160 }}>
                {saving ? 'Saving…' : '✓ Complete Setup'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
