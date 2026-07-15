-- ============================================================
-- e-Tempahan PS-JTM — Row-Level Security Policies (PRD §11.2)
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- AFTER running migration.sql and seed.sql
-- ============================================================
-- These policies enforce role-based access at the database level,
-- complementing the API-layer RBAC in the Next.js application.
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE profiles               ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment              ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings               ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_equipment      ENABLE ROW LEVEL SECURITY;
ALTER TABLE booking_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE blackout_dates         ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications          ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs             ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- Drop existing policies (safe to re-run)
-- ============================================================
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
DROP POLICY IF EXISTS "rooms_select_all" ON rooms;
DROP POLICY IF EXISTS "rooms_insert_admin" ON rooms;
DROP POLICY IF EXISTS "rooms_update_admin" ON rooms;
DROP POLICY IF EXISTS "rooms_delete_admin" ON rooms;
DROP POLICY IF EXISTS "eq_select_all" ON equipment;
DROP POLICY IF EXISTS "eq_insert_admin" ON equipment;
DROP POLICY IF EXISTS "eq_update_admin" ON equipment;
DROP POLICY IF EXISTS "eq_delete_admin" ON equipment;
DROP POLICY IF EXISTS "bookings_select" ON bookings;
DROP POLICY IF EXISTS "bookings_insert" ON bookings;
DROP POLICY IF EXISTS "bookings_update_own_pending" ON bookings;
DROP POLICY IF EXISTS "bookings_update_supervisor" ON bookings;
DROP POLICY IF EXISTS "notif_select_own" ON notifications;
DROP POLICY IF EXISTS "notif_update_own" ON notifications;
DROP POLICY IF EXISTS "audit_select_admin" ON audit_logs;
DROP POLICY IF EXISTS "blackout_select_all" ON blackout_dates;
DROP POLICY IF EXISTS "blackout_insert_sup" ON blackout_dates;

-- ============================================================
-- profiles (PRD §11.2)
-- Users can SELECT/UPDATE own profile; administrators can access all
-- ============================================================
CREATE POLICY "profiles_select_own_or_admin" ON profiles FOR SELECT
  USING (
    id = current_setting('app.current_user_id', true)
    OR current_setting('app.current_role', true) = 'administrator'
  );

CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  USING (
    id = current_setting('app.current_user_id', true)
    OR current_setting('app.current_role', true) = 'administrator'
  );

-- ============================================================
-- rooms (PRD §11.2)
-- SELECT open to all; INSERT/UPDATE/DELETE administrator only
-- ============================================================
CREATE POLICY "rooms_select_all" ON rooms FOR SELECT USING (true);
CREATE POLICY "rooms_insert_admin" ON rooms FOR INSERT
  WITH CHECK (current_setting('app.current_role', true) = 'administrator');
CREATE POLICY "rooms_update_admin" ON rooms FOR UPDATE
  USING (current_setting('app.current_role', true) = 'administrator');
CREATE POLICY "rooms_delete_admin" ON rooms FOR DELETE
  USING (current_setting('app.current_role', true) = 'administrator');

-- ============================================================
-- equipment (same as rooms)
-- ============================================================
CREATE POLICY "eq_select_all" ON equipment FOR SELECT USING (true);
CREATE POLICY "eq_insert_admin" ON equipment FOR INSERT
  WITH CHECK (current_setting('app.current_role', true) = 'administrator');
CREATE POLICY "eq_update_admin" ON equipment FOR UPDATE
  USING (current_setting('app.current_role', true) = 'administrator');
CREATE POLICY "eq_delete_admin" ON equipment FOR DELETE
  USING (current_setting('app.current_role', true) = 'administrator');

-- ============================================================
-- bookings (PRD §11.2)
-- SELECT: user sees own; supervisor/admin see all
-- INSERT: any authenticated user, user_id must match own
-- UPDATE: user can edit own (pending/draft/under_review only);
--         supervisor/admin can update any (approve/reject)
-- ============================================================
CREATE POLICY "bookings_select" ON bookings FOR SELECT
  USING (
    user_id = current_setting('app.current_user_id', true)
    OR current_setting('app.current_role', true) IN ('supervisor', 'administrator')
  );

CREATE POLICY "bookings_insert" ON bookings FOR INSERT
  WITH CHECK (user_id = current_setting('app.current_user_id', true));

CREATE POLICY "bookings_update_own_pending" ON bookings FOR UPDATE
  USING (
    user_id = current_setting('app.current_user_id', true)
    AND status IN ('pending', 'draft', 'under_review')
  );

CREATE POLICY "bookings_update_supervisor" ON bookings FOR UPDATE
  USING (
    current_setting('app.current_role', true) IN ('supervisor', 'administrator')
  );

-- ============================================================
-- notifications (PRD §11.2)
-- Users can only see/update their own notifications
-- ============================================================
CREATE POLICY "notif_select_own" ON notifications FOR SELECT
  USING (recipient_id = current_setting('app.current_user_id', true));

CREATE POLICY "notif_update_own" ON notifications FOR UPDATE
  USING (recipient_id = current_setting('app.current_user_id', true));

-- ============================================================
-- audit_logs (PRD §11.2)
-- Only administrator can read; written via service role
-- ============================================================
CREATE POLICY "audit_select_admin" ON audit_logs FOR SELECT
  USING (current_setting('app.current_role', true) = 'administrator');

-- ============================================================
-- blackout_dates (PRD §FR-6.3)
-- SELECT open to all; INSERT supervisor/administrator only
-- ============================================================
CREATE POLICY "blackout_select_all" ON blackout_dates FOR SELECT USING (true);
CREATE POLICY "blackout_insert_sup" ON blackout_dates FOR INSERT
  WITH CHECK (
    current_setting('app.current_role', true) IN ('supervisor', 'administrator')
  );

-- ============================================================
-- booking_equipment & booking_status_history
-- Access follows the parent booking's visibility
-- ============================================================
DROP POLICY IF EXISTS "be_select_via_booking" ON booking_equipment;
CREATE POLICY "be_select_via_booking" ON booking_equipment FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.id = booking_equipment.booking_id
      AND (
        b.user_id = current_setting('app.current_user_id', true)
        OR current_setting('app.current_role', true) IN ('supervisor', 'administrator')
      )
    )
  );

DROP POLICY IF EXISTS "bsh_select_via_booking" ON booking_status_history;
CREATE POLICY "bsh_select_via_booking" ON booking_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.id = booking_status_history.booking_id
      AND (
        b.user_id = current_setting('app.current_user_id', true)
        OR current_setting('app.current_role', true) IN ('supervisor', 'administrator')
      )
    )
  );

-- ============================================================
-- RLS policies complete!
-- The application sets session variables via:
--   SET LOCAL app.current_user_id = '<user_id>';
--   SET LOCAL app.current_role = '<role>';
-- at the start of each transaction (handled by Prisma middleware).
-- ============================================================
