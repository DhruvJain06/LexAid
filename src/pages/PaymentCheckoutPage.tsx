import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import {
  getSession,
  createRazorpayOrder,
  verifyRazorpayPayment,
  loadRazorpayScript,
  openRazorpayCheckout,
} from '@/lib/lexaid-api';

function fmtInr(n: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

export default function PaymentCheckoutPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const session = getSession();

  const appointmentId = Number(params.get('appointment_id') ?? 0);
  const roomId = params.get('room_id') ?? '';
  const amountInr = Number(params.get('amount') ?? 999);
  const lawyerName = params.get('lawyer') ?? 'Lawyer';

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paid, setPaid] = useState(false);

  const handlePay = async () => {
    if (!session.userId) { navigate('/login'); return; }
    setError(''); setLoading(true);
    try {
      await loadRazorpayScript();

      // Create order via Edge Function
      const order = await createRazorpayOrder({
        type: 'consultation',
        user_id: session.userId,
        appointment_id: appointmentId,
        lawyer_name: lawyerName,
        amount_inr: amountInr,
      });

      // Open Razorpay modal
      const resp = await openRazorpayCheckout({
        key: order.key_id,
        order_id: order.razorpay_order_id,
        amount: order.amount,
        currency: order.currency ?? 'INR',
        name: 'LexAid Consultation',
        description: `Consultation with ${lawyerName}`,
        prefill: { email: session.email ?? '' },
      });

      // Verify signature server-side
      await verifyRazorpayPayment({
        type: 'consultation',
        razorpay_payment_id: resp.razorpay_payment_id,
        razorpay_order_id: resp.razorpay_order_id ?? order.razorpay_order_id,
        razorpay_signature: resp.razorpay_signature,
        payment_id: order.payment_id,
        appointment_id: appointmentId,
      });

      setPaid(true);
      // Navigate into the consultation room after brief success display
      setTimeout(() => navigate(`/room/${roomId}?booked=1`), 1800);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'Payment dismissed by user') { setLoading(false); return; }
      setError(msg.includes('Razorpay credentials') || msg.includes('401')
        ? '⚙️ Invalid Razorpay credentials (401). Please verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in project settings — keys should start with rzp_test_ (test) or rzp_live_ (production).'
        : msg);
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--lx-bg)', color: 'var(--lx-text)' }}>
      <LexAidNavbar />

      <div style={{ maxWidth: 520, margin: '0 auto', padding: '64px 24px' }}>
        <div style={{
          background: 'var(--lx-surface)', border: '1px solid var(--lx-border)',
          borderRadius: 16, padding: '40px 36px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        }}>

          {paid ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: '#10b981', margin: '0 0 10px 0' }}>Payment Successful!</h2>
              <p style={{ color: 'var(--lx-text-muted)', fontSize: 14 }}>Entering consultation room…</p>
            </div>
          ) : (
            <>
              {/* Icon + title */}
              <div style={{ textAlign: 'center', marginBottom: 32 }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🔐</div>
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Confirm & Pay</h2>
                <p style={{ color: 'var(--lx-text-muted)', fontSize: 14, marginTop: 8 }}>
                  Your fee is held securely in escrow and released to the lawyer only after a successful consultation.
                </p>
              </div>

              {/* Summary */}
              <div style={{
                background: 'var(--lx-elevated)', borderRadius: 12,
                padding: '18px 20px', marginBottom: 24,
                border: '1px solid var(--lx-border)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: 'var(--lx-text-muted)' }}>Lawyer</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{lawyerName}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, color: 'var(--lx-text-muted)' }}>Type</span>
                  <span style={{ fontSize: 13 }}>Legal Consultation</span>
                </div>
                <div style={{ height: 1, background: 'var(--lx-border)', margin: '10px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>Total</span>
                  <span style={{ fontSize: 22, fontWeight: 900, color: 'var(--lx-primary)' }}>{fmtInr(amountInr)}</span>
                </div>
              </div>

              {/* Escrow info */}
              <div style={{
                background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.25)',
                borderRadius: 10, padding: '12px 14px', marginBottom: 24,
                fontSize: 12, color: 'var(--lx-text-muted)', lineHeight: 1.6,
              }}>
                🛡️ <strong>Escrow Protection:</strong> Your payment is held safely until the consultation ends.
                Full refund if the lawyer cancels.
              </div>

              {error && (
                <div style={{
                  background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#f87171', marginBottom: 16,
                }}>
                  {error}
                </div>
              )}

              <button
                className="lx-btn lx-btn-primary"
                style={{ width: '100%', fontSize: 16, padding: '14px 0', marginBottom: 10 }}
                onClick={handlePay}
                disabled={loading}
              >
                {loading ? '⏳ Opening Razorpay…' : `💳 Pay ${fmtInr(amountInr)} via Razorpay`}
              </button>

              {error && (
                <button
                  className="lx-btn"
                  style={{ width: '100%', fontSize: 13, padding: '10px 0', marginBottom: 10 }}
                  onClick={() => navigate(`/room/${roomId}?booked=1`)}
                >
                  Continue to Room (Demo — Skip Payment)
                </button>
              )}

              <button
                className="lx-btn lx-btn-ghost"
                style={{ width: '100%', fontSize: 13 }}
                onClick={() => navigate(-1)}
              >
                ← Cancel Booking
              </button>

              <p style={{ fontSize: 11, color: 'var(--lx-text-subtle)', textAlign: 'center', marginTop: 14 }}>
                Secured by Razorpay · UPI · Cards · Net Banking · Wallets
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
