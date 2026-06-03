import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LexAidNavbar from '@/components/lexaid/Navbar';
import {
  getSession, getLawyerProfiles, createDocumentReview,
  createRazorpayOrder, verifyRazorpayPayment,
  loadRazorpayScript, openRazorpayCheckout,
  getClientDocumentReviews, SEED_LAWYERS,
} from '@/lib/lexaid-api';
import type { LawyerProfile, DocumentReview } from '@/lib/lexaid-api';
import { supabase } from '@/lib/lexaid-api';

const REVIEW_FEE = 499;

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtInr(n: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: '#f59e0b', in_review: '#6366f1', completed: '#10b981', cancelled: '#ef4444',
  };
  const c = colors[status] ?? '#94a3b8';
  return (
    <span style={{
      fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
      padding: '3px 8px', borderRadius: 6,
      background: `${c}22`, border: `1px solid ${c}55`, color: c,
    }}>
      {status.replace('_', ' ')}
    </span>
  );
}

export default function DocumentReviewPage() {
  const navigate = useNavigate();
  const session = getSession();
  const fileRef = useRef<HTMLInputElement>(null);

  const [lawyers, setLawyers] = useState<LawyerProfile[]>([]);
  const [reviews, setReviews] = useState<DocumentReview[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [file, setFile] = useState<File | null>(null);
  const [selectedLawyer, setSelectedLawyer] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadStep, setUploadStep] = useState<'form' | 'confirm'>('form');
  const [pendingReviewId, setPendingReviewId] = useState<string | null>(null);

  useEffect(() => {
    if (!session.token || !session.userId) { navigate('/login'); return; }

    (async () => {
      console.log('[DocReview] useEffect started, session:', session);
      try {
        const profiles = await getLawyerProfiles();
        console.log('[DocReview] loaded lawyer profiles count:', Array.isArray(profiles) ? profiles.length : 0);
        setLawyers(profiles.filter((l) => l.is_verified));
      } catch (err) {
        console.warn('Failed to load lawyer profiles', err);
        setLawyers([]);
      }

      try {
        const rv = await getClientDocumentReviews(session.userId);
        console.log('[DocReview] loaded reviews count:', Array.isArray(rv) ? rv.length : 0);
        setReviews(rv);
      } catch (err) {
        console.warn('Failed to load document reviews', err);
        setReviews([]);
      }

      setLoading(false);
      if (lawyers.length === 0) {
        const seeded = SEED_LAWYERS.map((l, i) => ({
          id: -(i + 1),
          user_id: -(i + 1),
          full_name: l.name,
          specialization: l.specialization,
          experience_years: l.experience_years,
          is_verified: true,
        } as LawyerProfile));
        setLawyers(seeded);
      }
    })();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (f && f.size > 10 * 1024 * 1024) { setError('File too large. Maximum 10 MB.'); return; }
    setError('');
    setFile(f);
  };

  const handleUploadAndCreate = async () => {
    if (!file) { setError('Please select a document.'); return; }
    if (!selectedLawyer) { setError('Please select a lawyer.'); return; }
    if (!session.userId) { navigate('/login'); return; }

    setError(''); setUploading(true);
    try {
      // Upload file to consultation-docs bucket (already created for document sharing)
      const ext = file.name.split('.').pop() ?? 'pdf';
      const path = `reviews/${session.userId}/${Date.now()}.${ext}`;
      const { data: upload, error: uploadErr } = await supabase.storage
        .from('consultation-docs')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadErr) throw uploadErr;

      const { data: urlData } = supabase.storage.from('consultation-docs').getPublicUrl(upload.path);

      // Create document_review row
      const review = await createDocumentReview({
        client_id: session.userId,
        lawyer_profile_id: selectedLawyer,
        document_name: file.name,
        document_url: urlData.publicUrl,
        review_fee_inr: REVIEW_FEE,
      });

      setPendingReviewId(review.id);
      setUploadStep('confirm');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handlePay = async () => {
    if (!pendingReviewId || !session.userId) return;
    const lawyer = lawyers.find((l) => l.id === selectedLawyer);
    setError(''); setCheckoutLoading(true);
    try {
      await loadRazorpayScript();

      const order = await createRazorpayOrder({
        type: 'document_review',
        user_id: session.userId,
        document_review_id: pendingReviewId,
        document_name: file?.name ?? 'Legal Document',
        review_fee_inr: REVIEW_FEE,
        lawyer_name: lawyer?.full_name ?? 'Lawyer',
      });

      const resp = await openRazorpayCheckout({
        key: order.key_id,
        order_id: order.razorpay_order_id,
        amount: order.amount,
        currency: order.currency ?? 'INR',
        name: 'LexAid Document Review',
        description: order.description ?? `Review of "${file?.name ?? 'document'}"`,
        prefill: { email: session.email ?? '' },
      });

      await verifyRazorpayPayment({
        type: 'document_review',
        razorpay_payment_id: resp.razorpay_payment_id,
        razorpay_order_id: resp.razorpay_order_id ?? order.razorpay_order_id,
        razorpay_signature: resp.razorpay_signature,
        payment_id: order.payment_id,
        document_review_id: pendingReviewId,
      });

      // Refresh reviews list
      const updated = await getClientDocumentReviews(session.userId!);
      setReviews(updated);
      setUploadStep('form');
      setFile(null);
      setPendingReviewId(null);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg === 'Payment dismissed by user') { setCheckoutLoading(false); return; }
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

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>

        {/* Header */}
        <div style={{ marginBottom: 36 }}>
          <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 8px 0' }}>📄 Document Review</h1>
          <p style={{ color: 'var(--lx-text-muted)', fontSize: 14, margin: 0 }}>
            Upload a legal document and pay {fmtInr(REVIEW_FEE)} for a verified lawyer to review and provide feedback.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 24, alignItems: 'start' }}>

          {/* Upload Form */}
          <div style={{ background: 'var(--lx-surface)', border: '1px solid var(--lx-border)', borderRadius: 14, padding: 28 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 20px 0' }}>
              {uploadStep === 'form' ? 'Submit New Review Request' : 'Confirm & Pay'}
            </h2>

            {uploadStep === 'form' ? (
              <>
                {/* File upload */}
                <div
                  onClick={() => fileRef.current?.click()}
                  style={{
                    border: `2px dashed ${file ? 'var(--lx-primary)' : 'var(--lx-border)'}`,
                    borderRadius: 10, padding: '24px 16px', textAlign: 'center',
                    cursor: 'pointer', marginBottom: 16, transition: 'border-color 0.2s',
                    background: file ? 'rgba(99,102,241,0.04)' : 'transparent',
                  }}
                >
                  <div style={{ fontSize: 28, marginBottom: 6 }}>📁</div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                    {file ? file.name : 'Click to upload document'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--lx-text-muted)', marginTop: 4 }}>
                    PDF or image · Max 10 MB
                  </div>
                  {file && (
                    <div style={{ fontSize: 12, color: '#10b981', marginTop: 4 }}>
                      {(file.size / 1024).toFixed(0)} KB · Ready
                    </div>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />

                {/* Lawyer selector */}
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                  Select Lawyer
                </label>
                <div style={{ marginBottom: 16, position: 'relative' }}>
                  {lawyers.length === 0 ? (
                    <div style={{ color: 'var(--lx-text-muted)', fontSize: 13 }}>No lawyers available.</div>
                  ) : (
                    <>
                      <input
                        type="text"
                        placeholder="Search lawyers by name or specialization"
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setShowSuggestions(true); }}
                        onFocus={() => setShowSuggestions(true)}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--lx-border)', marginBottom: 8 }}
                      />
                      {showSuggestions && (
                        <div style={{ position: 'absolute', left: 0, right: 0, zIndex: 50, background: 'var(--lx-surface)', border: '1px solid var(--lx-border)', borderRadius: 8, maxHeight: 220, overflow: 'auto' }}>
                          {(() => {
                            const q = search.trim().toLowerCase();
                            const list = (q === '' ? lawyers : lawyers.filter((l) => (`${l.full_name} ${l.specialization}`).toLowerCase().includes(q))).slice(0, 12);
                            if (list.length === 0) return <div style={{ padding: 10, color: 'var(--lx-text-muted)' }}>No matches</div>;
                            return list.map((l) => (
                              <div
                                key={l.id}
                                onMouseDown={(e) => { e.preventDefault(); setSelectedLawyer(l.id); setSearch(l.full_name); setShowSuggestions(false); }}
                                style={{ padding: '10px 12px', cursor: 'pointer', borderBottom: '1px solid var(--lx-border)' }}
                              >
                                <div style={{ fontSize: 14, fontWeight: 700 }}>{l.full_name}</div>
                                <div style={{ fontSize: 12, color: 'var(--lx-text-muted)', marginTop: 3 }}>{l.specialization} · {l.experience_years}y</div>
                              </div>
                            ));
                          })()}
                        </div>
                      )}

                      {selectedLawyer && (
                        <div style={{ marginTop: 8 }}>
                          <div style={{ fontSize: 13, fontWeight: 700 }}>{lawyers.find((x) => x.id === selectedLawyer)?.full_name ?? '—'}</div>
                          <div style={{ fontSize: 12, color: 'var(--lx-text-muted)' }}>{lawyers.find((x) => x.id === selectedLawyer)?.specialization ?? ''} · {lawyers.find((x) => x.id === selectedLawyer)?.experience_years ?? ''}y</div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Fee summary */}
                <div style={{
                  background: 'var(--lx-elevated)', borderRadius: 8,
                  padding: '12px 14px', marginBottom: 16,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  border: '1px solid var(--lx-border)',
                }}>
                  <span style={{ fontSize: 13, color: 'var(--lx-text-muted)' }}>Review Fee</span>
                  <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--lx-primary)' }}>{fmtInr(REVIEW_FEE)}</span>
                </div>

                {error && (
                  <div style={{ fontSize: 13, color: '#f87171', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '8px 12px', marginBottom: 12 }}>
                    {error}
                  </div>
                )}

                <button
                  className="lx-btn lx-btn-primary"
                  style={{ width: '100%', padding: '12px 0' }}
                  onClick={handleUploadAndCreate}
                  disabled={uploading || !file || !selectedLawyer}
                >
                  {uploading ? '⏳ Uploading…' : '📤 Upload & Continue to Payment'}
                </button>
              </>
            ) : (
              // Confirm step
              <>
                <div style={{
                  background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)',
                  borderRadius: 10, padding: '14px 16px', marginBottom: 20,
                }}>
                  <div style={{ fontSize: 13, color: '#10b981', fontWeight: 700, marginBottom: 6 }}>✅ Document Uploaded</div>
                  <div style={{ fontSize: 13 }}><strong>{file?.name}</strong></div>
                  <div style={{ fontSize: 12, color: 'var(--lx-text-muted)', marginTop: 4 }}>
                    Lawyer: {lawyers.find((l) => l.id === selectedLawyer)?.full_name ?? '—'}
                  </div>
                </div>

                <div style={{
                  background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.25)',
                  borderRadius: 10, padding: '12px 14px', marginBottom: 20,
                  fontSize: 12, color: 'var(--lx-text-muted)', lineHeight: 1.6,
                }}>
                  🛡️ Pay {fmtInr(REVIEW_FEE)} to unlock the review. The lawyer will be notified and will provide written feedback within 24–48 hours.
                </div>

                {error && (
                  <div style={{ fontSize: 13, color: '#f87171', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '8px 12px', marginBottom: 12 }}>
                    {error}
                  </div>
                )}

                <button
                  className="lx-btn lx-btn-primary"
                  style={{ width: '100%', padding: '13px 0', marginBottom: 10 }}
                  onClick={handlePay}
                  disabled={checkoutLoading}
                >
                  {checkoutLoading ? '⏳ Opening Razorpay…' : `💳 Pay ${fmtInr(REVIEW_FEE)} via Razorpay`}
                </button>
                <button
                  className="lx-btn lx-btn-ghost"
                  style={{ width: '100%', fontSize: 13 }}
                  onClick={() => { setUploadStep('form'); setFile(null); setPendingReviewId(null); setError(''); }}
                >
                  ← Start Over
                </button>
              </>
            )}
          </div>

          {/* Past reviews */}
          <div style={{ background: 'var(--lx-surface)', border: '1px solid var(--lx-border)', borderRadius: 14, padding: 28 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 18px 0' }}>Your Review Requests</h2>
            {loading ? (
              <div style={{ color: 'var(--lx-text-muted)', fontSize: 13 }}>Loading…</div>
            ) : reviews.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>📋</div>
                <p style={{ color: 'var(--lx-text-muted)', fontSize: 13, margin: 0 }}>No review requests yet.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {reviews.map((r) => (
                  <div key={r.id} style={{
                    background: 'var(--lx-elevated)', borderRadius: 10,
                    padding: '14px 16px', border: '1px solid var(--lx-border)',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, wordBreak: 'break-all' }}>{r.document_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--lx-text-subtle)', marginTop: 2 }}>{fmtDate(r.created_at)}</div>
                        {r.feedback && (
                          <div style={{
                            marginTop: 8, fontSize: 12, color: 'var(--lx-text-muted)',
                            background: 'rgba(16,185,129,0.06)', borderRadius: 6,
                            padding: '6px 8px', border: '1px solid rgba(16,185,129,0.2)',
                          }}>
                            💬 {r.feedback}
                          </div>
                        )}
                      </div>
                      <div style={{ flexShrink: 0 }}>
                        <StatusBadge status={r.review_status} />
                      </div>
                    </div>
                    {!r.review_fee_paid && r.stripe_session_id && (
                      <div style={{ fontSize: 11, color: '#f59e0b', marginTop: 6 }}>
                        ⚠️ Payment pending
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
