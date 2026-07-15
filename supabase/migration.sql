-- ============================================================
-- e-Tempahan PS-JTM — Database Migration (Supabase PostgreSQL)
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- Creates all 9 tables per PRD §10 Data Model
-- ============================================================

-- Enable pgcrypto for gen_random_uuid() and crypt() (bcrypt password hashing)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============================================================
-- 1. profiles (PRD §10.1 — extends auth identity)
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id                    TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email                 TEXT UNIQUE NOT NULL,
  password              TEXT NOT NULL,
  full_name             TEXT NOT NULL,
  phone_no              TEXT,
  bahagian              TEXT,
  role                  TEXT NOT NULL DEFAULT 'user'
                        CHECK (role IN ('user', 'supervisor', 'administrator')),
  is_active             BOOLEAN NOT NULL DEFAULT true,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until          TIMESTAMPTZ,
  last_login_at         TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- ============================================================
-- 2. rooms (PRD §10.2 — Bilik Kuliah)
-- ============================================================
CREATE TABLE IF NOT EXISTS rooms (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  room_name   TEXT NOT NULL,
  location    TEXT NOT NULL,
  capacity    INTEGER NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  image_url   TEXT,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rooms_active ON rooms(is_active);

-- ============================================================
-- 3. equipment (PRD §10.3 — Peralatan)
-- ============================================================
CREATE TABLE IF NOT EXISTS equipment (
  id                 TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  equipment_name     TEXT NOT NULL,
  quantity_available INTEGER NOT NULL DEFAULT 0,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 4. bookings (PRD §10.4 — Tempahan)
-- status: draft | pending | under_review | approved | rejected | cancelled | completed
-- ============================================================
CREATE TABLE IF NOT EXISTS bookings (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id           TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  room_id           TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  applicant_name    TEXT NOT NULL,
  phone_no          TEXT NOT NULL,
  email             TEXT NOT NULL,
  course_name       TEXT NOT NULL,
  start_time        TIMESTAMPTZ NOT NULL,
  end_time          TIMESTAMPTZ NOT NULL,
  participant_count INTEGER,
  status            TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('draft','pending','under_review','approved','rejected','cancelled','completed')),
  approved_by       TEXT REFERENCES profiles(id),
  remarks           TEXT,
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_room ON bookings(room_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_time ON bookings(start_time, end_time);

-- Double-booking prevention for approved bookings (PRD §18 risk mitigation)
CREATE UNIQUE INDEX IF NOT EXISTS idx_no_double_booking_approved
  ON bookings (room_id, start_time, end_time)
  WHERE status = 'approved';

-- ============================================================
-- 5. booking_equipment (PRD §10.5 — Junction table)
-- ============================================================
CREATE TABLE IF NOT EXISTS booking_equipment (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  booking_id   TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  equipment_id TEXT NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  quantity     INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_be_booking ON booking_equipment(booking_id);
CREATE INDEX IF NOT EXISTS idx_be_equipment ON booking_equipment(equipment_id);

-- ============================================================
-- 6. booking_status_history (PRD §10.6 — Audit Status)
-- ============================================================
CREATE TABLE IF NOT EXISTS booking_status_history (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by TEXT NOT NULL REFERENCES profiles(id),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  remarks    TEXT
);
CREATE INDEX IF NOT EXISTS idx_bsh_booking ON booking_status_history(booking_id);

-- ============================================================
-- 7. blackout_dates (PRD §FR-6.3 — maintenance blackout)
-- ============================================================
CREATE TABLE IF NOT EXISTS blackout_dates (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  room_id    TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time   TIMESTAMPTZ NOT NULL,
  reason     TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_blackout_room ON blackout_dates(room_id);

-- ============================================================
-- 8. notifications (PRD §10.7)
-- type: conflict | room_full | cancelled | approved | rejected | reminder | escalation | new_booking | returned
-- channel: in_app | email | both
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  recipient_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  booking_id   TEXT REFERENCES bookings(id) ON DELETE CASCADE,
  type         TEXT NOT NULL
               CHECK (type IN ('conflict','room_full','cancelled','approved','rejected','reminder','escalation','new_booking','returned')),
  message      TEXT NOT NULL,
  is_read      BOOLEAN NOT NULL DEFAULT false,
  channel      TEXT NOT NULL DEFAULT 'in_app'
               CHECK (channel IN ('in_app','email','both')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notif_recipient ON notifications(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notif_created ON notifications(created_at);

-- ============================================================
-- 9. audit_logs (PRD §10.8)
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  actor_id     TEXT REFERENCES profiles(id),
  action       TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id    TEXT,
  metadata     TEXT,
  ip_address   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);

-- ============================================================
-- updated_at trigger (auto-update on row change)
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated ON profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_rooms_updated ON rooms;
CREATE TRIGGER trg_rooms_updated BEFORE UPDATE ON rooms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_equipment_updated ON equipment;
CREATE TRIGGER trg_equipment_updated BEFORE UPDATE ON equipment
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated ON bookings;
CREATE TRIGGER trg_bookings_updated BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- Migration complete. Run seed.sql next.
-- ============================================================
