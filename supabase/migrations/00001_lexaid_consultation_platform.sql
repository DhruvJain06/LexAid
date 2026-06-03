
-- ── Lawyer profiles ───────────────────────────────────────────────
CREATE TABLE lawyer_profiles (
  id               BIGSERIAL PRIMARY KEY,
  user_id          BIGINT NOT NULL UNIQUE,   -- references mock-auth userId
  full_name        TEXT NOT NULL,
  email            TEXT NOT NULL UNIQUE,
  specialization   TEXT NOT NULL,            -- Criminal Law | Property Law | Family Law | Consumer Law | RTI | Labour Law | Cyber Law
  secondary_specs  TEXT[] DEFAULT '{}',
  experience_years INT NOT NULL DEFAULT 0,
  bar_council_id   TEXT NOT NULL,
  bar_council_state TEXT NOT NULL,
  bio              TEXT NOT NULL DEFAULT '',
  languages        TEXT[] DEFAULT '{English,Hindi}',
  court_practice   TEXT[] DEFAULT '{}',      -- District Court | High Court | Supreme Court
  fee_per_hour     INT NOT NULL DEFAULT 500, -- INR
  is_verified      BOOLEAN NOT NULL DEFAULT FALSE,
  is_profile_complete BOOLEAN NOT NULL DEFAULT FALSE,
  profile_photo_url TEXT DEFAULT '',
  terms_accepted   BOOLEAN NOT NULL DEFAULT FALSE,
  terms_accepted_at TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Time slots (lawyer availability) ─────────────────────────────
CREATE TABLE time_slots (
  id          BIGSERIAL PRIMARY KEY,
  lawyer_id   BIGINT NOT NULL REFERENCES lawyer_profiles(id) ON DELETE CASCADE,
  slot_date   DATE NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  is_booked   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (lawyer_id, slot_date, start_time)
);

CREATE INDEX idx_time_slots_lawyer_date ON time_slots(lawyer_id, slot_date);
CREATE INDEX idx_time_slots_available   ON time_slots(slot_date, is_booked) WHERE is_booked = FALSE;

-- ── Appointments ──────────────────────────────────────────────────
CREATE TABLE appointments (
  id                  BIGSERIAL PRIMARY KEY,
  client_id           BIGINT NOT NULL,
  lawyer_id           BIGINT NOT NULL REFERENCES lawyer_profiles(id),
  slot_id             BIGINT NOT NULL REFERENCES time_slots(id),
  room_id             UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  problem_description TEXT NOT NULL DEFAULT '',
  domain              TEXT NOT NULL DEFAULT '',
  status              TEXT NOT NULL DEFAULT 'booked'
                        CHECK (status IN ('booked','active','completed','cancelled','violated')),
  violation_reason    TEXT DEFAULT NULL,
  transcript_summary  TEXT DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_appointments_client ON appointments(client_id);
CREATE INDEX idx_appointments_lawyer ON appointments(lawyer_id);
CREATE INDEX idx_appointments_room   ON appointments(room_id);

-- ── Consultation messages (Supabase Realtime) ─────────────────────
CREATE TABLE consultation_messages (
  id             BIGSERIAL PRIMARY KEY,
  appointment_id BIGINT NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  sender_id      BIGINT NOT NULL,
  sender_role    TEXT NOT NULL CHECK (sender_role IN ('client','lawyer','guardian')),
  content        TEXT NOT NULL,
  is_flagged     BOOLEAN NOT NULL DEFAULT FALSE,
  flag_reason    TEXT DEFAULT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_messages_appointment ON consultation_messages(appointment_id, created_at);

-- Enable Realtime on messages
ALTER PUBLICATION supabase_realtime ADD TABLE consultation_messages;

-- ── Violations (Guardian-detected bypass attempts) ────────────────
CREATE TABLE violations (
  id              BIGSERIAL PRIMARY KEY,
  appointment_id  BIGINT NOT NULL REFERENCES appointments(id),
  lawyer_id       BIGINT NOT NULL REFERENCES lawyer_profiles(id),
  message_id      BIGINT REFERENCES consultation_messages(id),
  pattern_matched TEXT NOT NULL,
  action_taken    TEXT NOT NULL DEFAULT 'cancelled',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Notifications ─────────────────────────────────────────────────
CREATE TABLE notifications (
  id             BIGSERIAL PRIMARY KEY,
  user_id        BIGINT NOT NULL,
  type           TEXT NOT NULL CHECK (type IN ('booking','cancellation','violation','reminder','system')),
  title          TEXT NOT NULL,
  body           TEXT NOT NULL,
  appointment_id BIGINT REFERENCES appointments(id),
  is_read        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read, created_at DESC);

-- Enable Realtime on notifications
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ── RLS: disabled for mock-auth platform (userId from sessionStorage) ─
ALTER TABLE lawyer_profiles        DISABLE ROW LEVEL SECURITY;
ALTER TABLE time_slots             DISABLE ROW LEVEL SECURITY;
ALTER TABLE appointments           DISABLE ROW LEVEL SECURITY;
ALTER TABLE consultation_messages  DISABLE ROW LEVEL SECURITY;
ALTER TABLE violations             DISABLE ROW LEVEL SECURITY;
ALTER TABLE notifications          DISABLE ROW LEVEL SECURITY;
