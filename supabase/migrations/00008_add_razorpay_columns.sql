
-- ── payments: add Razorpay columns alongside existing Stripe columns ──
ALTER TABLE public.payments
  ADD COLUMN razorpay_order_id        text UNIQUE,
  ADD COLUMN razorpay_payment_id      text,
  ADD COLUMN razorpay_signature       text;

CREATE INDEX idx_payments_razorpay_order ON public.payments(razorpay_order_id);

-- ── subscriptions: add Razorpay subscription columns ──
ALTER TABLE public.subscriptions
  ADD COLUMN razorpay_subscription_id text UNIQUE,
  ADD COLUMN razorpay_plan_id         text;

-- ── document_reviews: add Razorpay order column ──
ALTER TABLE public.document_reviews
  ADD COLUMN razorpay_order_id  text UNIQUE,
  ADD COLUMN razorpay_payment_id text;
