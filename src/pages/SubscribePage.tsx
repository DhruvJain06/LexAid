import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import {
  getSession,
  createRazorpayOrder,
  verifyRazorpayPayment,
  loadRazorpayScript,
  openRazorpayCheckout,
  getUserSubscription,
  getUserPayments,
} from '@/lib/lexaid-api';
import type { Subscription, Payment } from '@/lib/lexaid-api';

const PLAN_FEATURES = [
  '✅ Unlimited AI legal chat queries',
  '✅ 1 free video consultation per month',
  '✅ Priority lawyer matching',
  '✅ Citation-backed AI answers',
  '✅ Access to document review service',
  '✅ Consultation transcript & compliance reports',
];

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: '#10b981', incomplete: '#f59e0b', cancelled: '#ef4444',
    expired: '#ef4444', pending: '#f59e0b', held: '#6366f1',
    released: '#10b981', failed: '#ef4444', refunded: '#94a3b8',
  };
  const color = colors[status] ?? '#94a3b8';
  return (
    <span style={{
      fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
      padding: '3px 8px', borderRadius: 6,
      background: `${color}22`, border: `1px solid ${color}55`, color,
    }}>
      {status}
    </span>
  );
}

export default function SubscribePage() {
  const navigate = useNavigate();
  const session = getSession();
  const [sub, setSub] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session.token || !session.userId) { navigate('/login'); return; }
    Promise.all([
      getUserSubscription(session.userId),
      getUserPayments(session.userId),
    ]).then(([s, p]) => {
      setSub(s);
      setPayments(p);
    }).catch(console.warn).finally(() => setLoading(false));
  }, []);

  const isActive = sub?.status === 'active' && sub.current_period_end
    ? new Date(sub.current_period_end) > new Date()
    : false;

  const handleSubscribe = async () => {
    if (!session.userId) { navigate('/login'); return; }
    setError(''); setCheckoutLoading(true);
    try {
      await loadRazorpayScript();
      const order = await createRazorpayOrder({ type: 'subscription', user_id: session.userId });
      const resp = await openRazorpayCheckout({
        key: order.key_id,
        subscription_id: order.razorpay_subscription_id,
        name: 'LexAid Premium',
        description: 'Unlimited AI Chat + 1 free consultation/month — ₹299/month',
        prefill: { email: session.email ?? '' },
      });
      // Verify the payment server-side
      await verifyRazorpayPayment({
        type: 'subscription',
        razorpay_payment_id: resp.razorpay_payment_id,
        razorpay_subscription_id: resp.razorpay_subscription_id ?? order.razorpay_subscription_id,
        razorpay_signature: resp.razorpay_signature,
        user_id: session.userId,
      });
      // Refresh subscription state
      const updated = await getUserSubscription(session.userId);
      setSub(updated);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'Payment dismissed by user') return; // user closed modal — no error shown
      setError(msg.includes('Razorpay credentials') || msg.includes('401')
        ? '⚙️ Invalid Razorpay credentials (401). Please verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in project settings — keys should start with rzp_test_ (test) or rzp_live_ (production).'
        : msg);
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--lx-bg)', color: 'var(--lx-text)' }}>
      <LexAidNavbar />

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--lx-primary)', marginBottom: 8 }}>
            LexAid Premium
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 800, margin: 0, lineHeight: 1.25 }}>
            Unlimited Legal Access
          </h1>
          <p style={{ color: 'var(--lx-text-muted)', marginTop: 12, fontSize: 15 }}>
            Get unlimited AI chat queries and priority consultation access for just ₹299/month.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 24, alignItems: 'start' }}>

          {/* Plan Card */}
          <div style={{
            background: 'var(--lx-surface)', border: '1.5px solid var(--lx-primary)',
            borderRadius: 16, padding: 32, boxShadow: '0 8px 32px rgba(99,102,241,0.15)',
          }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 24 }}>
              <span style={{ fontSize: 40, fontWeight: 900, color: 'var(--lx-primary)' }}>₹299</span>
              <span style={{ color: 'var(--lx-text-muted)', fontSize: 14 }}>/month</span>
            </div>

            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {PLAN_FEATURES.map((f, i) => (
                <li key={i} style={{ fontSize: 14, color: 'var(--lx-text)' }}>{f}</li>
              ))}
            </ul>

            {isActive ? (
              <div style={{
                background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.4)',
                borderRadius: 10, padding: '14px 18px', textAlign: 'center',
              }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#10b981' }}>✓ Subscribed</div>
                <div style={{ fontSize: 12, color: 'var(--lx-text-muted)', marginTop: 4 }}>
                  Active until {fmtDate(sub?.current_period_end ?? null)}
                </div>
              </div>
            ) : (
              <>
                {error && (
                  <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#f87171', marginBottom: 12 }}>
                    {error.includes('Razorpay credentials') || error.includes('401')
                      ? '⚙️ Invalid Razorpay credentials (401). Please verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in project settings — keys should start with rzp_test_ (test) or rzp_live_ (production).'
                      : error}
                  </div>
                )}
                <button
                  className="lx-btn lx-btn-primary"
                  style={{ width: '100%', fontSize: 16, padding: '14px 0' }}
                  onClick={handleSubscribe}
                  disabled={checkoutLoading || loading}
                >
                  {checkoutLoading ? '⏳ Opening Razorpay…' : '🚀 Subscribe Now — ₹299/month'}
                </button>
                <p style={{ fontSize: 11, color: 'var(--lx-text-subtle)', textAlign: 'center', marginTop: 10 }}>
                  Secure payment via Razorpay · UPI, Cards, NetBanking · Cancel anytime
                </p>
              </>
            )}
          </div>

          {/* Subscription Status + Payment History */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Current Status */}
            <div style={{ background: 'var(--lx-surface)', border: '1px solid var(--lx-border)', borderRadius: 12, padding: 24 }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: 15, fontWeight: 700 }}>Subscription Status</h3>
              {loading ? (
                <div style={{ color: 'var(--lx-text-muted)', fontSize: 13 }}>Loading…</div>
              ) : sub ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: 'var(--lx-text-muted)' }}>Plan</span>
                    <span style={{ fontSize: 13, fontWeight: 600, textTransform: 'capitalize' }}>{sub.plan}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: 'var(--lx-text-muted)' }}>Status</span>
                    <StatusBadge status={sub.status} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, color: 'var(--lx-text-muted)' }}>Renews</span>
                    <span style={{ fontSize: 13 }}>{fmtDate(sub.current_period_end)}</span>
                  </div>
                </div>
              ) : (
                <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', margin: 0 }}>No active subscription. Subscribe to unlock premium features.</p>
              )}
            </div>

            {/* Payment History */}
            <div style={{ background: 'var(--lx-surface)', border: '1px solid var(--lx-border)', borderRadius: 12, padding: 24 }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: 15, fontWeight: 700 }}>Payment History</h3>
              {loading ? (
                <div style={{ color: 'var(--lx-text-muted)', fontSize: 13 }}>Loading…</div>
              ) : payments.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--lx-text-muted)', margin: 0 }}>No payments yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {payments.slice(0, 8).map((p) => (
                    <div key={p.id} style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '10px 12px', background: 'var(--lx-elevated)',
                      borderRadius: 8, border: '1px solid var(--lx-border)',
                    }}>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'capitalize' }}>{p.payment_type.replace('_', ' ')}</div>
                        <div style={{ fontSize: 11, color: 'var(--lx-text-subtle)', marginTop: 2 }}>{fmtDate(p.created_at)}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 700 }}>{fmtInr(p.amount_inr)}</span>
                        <StatusBadge status={p.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

        {/* CTA links */}
        <div style={{ display: 'flex', gap: 20, justifyContent: 'center', marginTop: 40, flexWrap: 'wrap' }}>
          <button className="lx-btn" onClick={() => navigate('/chat')} style={{ fontSize: 13 }}>
            💬 Try AI Chat
          </button>
          <button className="lx-btn" onClick={() => navigate('/consult')} style={{ fontSize: 13 }}>
            ⚖️ Book Consultation
          </button>
          <button className="lx-btn" onClick={() => navigate('/documents/review')} style={{ fontSize: 13 }}>
            📄 Document Review
          </button>
        </div>

      </div>
    </div>
  );
}
