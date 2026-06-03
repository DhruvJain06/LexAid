import { useNavigate, useSearchParams } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';

const TYPE_LABELS: Record<string, string> = {
  consultation: 'Consultation Payment',
  subscription: 'Premium Subscription',
  document_review: 'Document Review',
};

export default function PaymentSuccessPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const type = params.get('type') ?? 'consultation';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--lx-bg)', color: 'var(--lx-text)' }}>
      <LexAidNavbar />

      <div style={{ maxWidth: 480, margin: '0 auto', padding: '80px 24px' }}>
        <div style={{
          background: 'var(--lx-surface)', border: '1px solid var(--lx-border)',
          borderRadius: 16, padding: '48px 36px', textAlign: 'center',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
        }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
          <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 10px 0', color: '#10b981' }}>
            Payment Confirmed!
          </h2>
          <p style={{ color: 'var(--lx-text-muted)', fontSize: 14, margin: '0 0 28px 0' }}>
            Your <strong>{TYPE_LABELS[type] ?? 'payment'}</strong> has been verified and confirmed via Razorpay.
          </p>

          {type === 'consultation' && (
            <div style={{
              background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.25)',
              borderRadius: 10, padding: '12px 14px', marginBottom: 24,
              fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.6,
            }}>
              🛡️ Your consultation fee is held in escrow and released to the lawyer after a successful session.
            </div>
          )}

          {type === 'subscription' && (
            <div style={{
              background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)',
              borderRadius: 10, padding: '12px 14px', marginBottom: 24,
              fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.6,
            }}>
              🚀 You now have unlimited AI chat access and priority consultation booking.
            </div>
          )}

          {type === 'document_review' && (
            <div style={{
              background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)',
              borderRadius: 10, padding: '12px 14px', marginBottom: 24,
              fontSize: 13, color: 'var(--lx-text-muted)', lineHeight: 1.6,
            }}>
              📋 Your document has been assigned to the lawyer. Expect feedback within 24–48 hours.
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {type === 'subscription' && (
              <button className="lx-btn lx-btn-primary" style={{ padding: '13px 0', fontSize: 15 }} onClick={() => navigate('/subscribe')}>
                → View Subscription
              </button>
            )}
            {type === 'document_review' && (
              <button className="lx-btn lx-btn-primary" style={{ padding: '13px 0', fontSize: 15 }} onClick={() => navigate('/documents/review')}>
                → View Review Requests
              </button>
            )}
            {type === 'consultation' && (
              <button className="lx-btn lx-btn-primary" style={{ padding: '13px 0', fontSize: 15 }} onClick={() => navigate('/my-appointments')}>
                → My Appointments
              </button>
            )}
            <button className="lx-btn lx-btn-ghost" style={{ fontSize: 13 }} onClick={() => navigate('/chat')}>
              💬 Go to AI Chat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
