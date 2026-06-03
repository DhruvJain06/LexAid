
-- ── Enums ─────────────────────────────────────────────────────────
CREATE TYPE payment_status     AS ENUM ('pending', 'held', 'released', 'refunded', 'failed');
CREATE TYPE subscription_status AS ENUM ('active', 'cancelled', 'expired', 'incomplete');
CREATE TYPE review_status       AS ENUM ('pending', 'in_review', 'completed', 'cancelled');

-- ── payments ─────────────────────────────────────────────────────
-- user_id is a bigint referencing the app's internal users system
CREATE TABLE public.payments (
  id                        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                   bigint NOT NULL,
  appointment_id            bigint REFERENCES appointments(id),
  stripe_session_id         text UNIQUE,
  stripe_payment_intent_id  text,
  amount_inr                numeric(12,2) NOT NULL,
  fee_tier                  text NOT NULL DEFAULT 'full',
  status                    payment_status NOT NULL DEFAULT 'pending',
  payment_type              text NOT NULL DEFAULT 'consultation',
  customer_email            text,
  customer_name             text,
  completed_at              timestamptz,
  created_at                timestamptz DEFAULT now(),
  updated_at                timestamptz DEFAULT now()
);

CREATE INDEX idx_payments_user_id        ON public.payments(user_id);
CREATE INDEX idx_payments_appointment_id ON public.payments(appointment_id);
CREATE INDEX idx_payments_session_id     ON public.payments(stripe_session_id);
CREATE INDEX idx_payments_status         ON public.payments(status);

-- ── subscriptions ────────────────────────────────────────────────
CREATE TABLE public.subscriptions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 bigint NOT NULL UNIQUE,
  stripe_subscription_id  text UNIQUE,
  stripe_customer_id      text,
  stripe_session_id       text,
  plan                    text NOT NULL DEFAULT 'premium',
  status                  subscription_status NOT NULL DEFAULT 'incomplete',
  current_period_end      timestamptz,
  cancel_at_period_end    boolean NOT NULL DEFAULT false,
  created_at              timestamptz DEFAULT now(),
  updated_at              timestamptz DEFAULT now()
);

CREATE INDEX idx_subscriptions_user_id ON public.subscriptions(user_id);

-- ── document_reviews ─────────────────────────────────────────────
CREATE TABLE public.document_reviews (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id           bigint NOT NULL,
  lawyer_profile_id   bigint REFERENCES lawyer_profiles(id),
  document_name       text NOT NULL,
  document_url        text NOT NULL,
  review_fee_inr      numeric(10,2) NOT NULL DEFAULT 499.00,
  review_fee_paid     boolean NOT NULL DEFAULT false,
  review_status       review_status NOT NULL DEFAULT 'pending',
  feedback            text,
  stripe_session_id   text UNIQUE,
  payment_id          uuid REFERENCES payments(id),
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);

CREATE INDEX idx_doc_reviews_client_id         ON public.document_reviews(client_id);
CREATE INDEX idx_doc_reviews_lawyer_profile_id ON public.document_reviews(lawyer_profile_id);
CREATE INDEX idx_doc_reviews_status            ON public.document_reviews(review_status);

-- ── No RLS on these tables (custom bigint-based auth, not Supabase Auth) ──
-- Access is controlled exclusively via service-role Edge Functions

-- ── Add payment_id to appointments ────────────────────────────────
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS payment_id uuid REFERENCES payments(id);
