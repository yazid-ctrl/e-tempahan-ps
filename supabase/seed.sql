-- ============================================================
-- e-Tempahan PS-JTM — Seed Data (Supabase PostgreSQL)
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- AFTER running migration.sql
-- Password for all users: JTM@pass2026 (bcrypt-hashed via pgcrypto)
-- ============================================================

-- Clean existing data (safe to re-run)
DELETE FROM audit_logs;
DELETE FROM notifications;
DELETE FROM booking_status_history;
DELETE FROM booking_equipment;
DELETE FROM blackout_dates;
DELETE FROM bookings;
DELETE FROM equipment;
DELETE FROM rooms;
DELETE FROM profiles;

-- ============================================================
-- USERS (8 users: 1 admin, 2 supervisors, 5 users)
-- ============================================================
INSERT INTO profiles (id, email, password, full_name, phone_no, bahagian, role, is_active, last_login_at) VALUES
('u-admin', 'admin@jtm.gov.my',       crypt('JTM@pass2026', gen_salt('bf', 12)), 'Ahmad Faizal bin Rahman',     '012-3456789', 'Unit Teknologi Maklumat',         'administrator', true, now()),
('u-sup1',  'supervisor@jtm.gov.my',   crypt('JTM@pass2026', gen_salt('bf', 12)), 'Siti Aishah binti Abdullah',  '013-9876543', 'Pusat Sumber',                    'supervisor',    true, now()),
('u-sup2',  'norliza@jtm.gov.my',      crypt('JTM@pass2026', gen_salt('bf', 12)), 'Norliza binti Hassan',        '016-1122334', 'Pusat Sumber',                    'supervisor',    true, null),
('u-u1',    'kumar@jtm.gov.my',        crypt('JTM@pass2026', gen_salt('bf', 12)), 'Kumar a/l Raju',              '017-5556677', 'Bahagian Latihan Teknologikal',   'user',          true, null),
('u-u2',    'mei@jtm.gov.my',          crypt('JTM@pass2026', gen_salt('bf', 12)), 'Lim Mei Ling',                '018-2233445', 'Bahagian Penyelidikan',           'user',          true, null),
('u-u3',    'abu@jtm.gov.my',          crypt('JTM@pass2026', gen_salt('bf', 12)), 'Abu Bakar bin Osman',         '019-7766554', 'Bahagian Pembangunan Kemahiran',  'user',          true, null),
('u-u4',    'devi@jtm.gov.my',         crypt('JTM@pass2026', gen_salt('bf', 12)), 'Devi a/p Subramaniam',        '011-1234567', 'Bahagian Latihan Teknologikal',   'user',          true, null),
('u-u5',    'rosli@jtm.gov.my',        crypt('JTM@pass2026', gen_salt('bf', 12)), 'Rosli bin Che Hassan',        '014-8889990', 'Bahagian Perancangan',            'user',          true, null);

-- ============================================================
-- ROOMS (6 rooms)
-- ============================================================
INSERT INTO rooms (id, room_name, location, capacity, is_active, description) VALUES
('r-1', 'Bilik Kuliah PS-1',     'Aras 1, Pusat Sumber JTM', 40, true,  'Bilik kuliah utama dengan projektor HD dan sistem PA.'),
('r-2', 'Bilik Kuliah PS-2',     'Aras 1, Pusat Sumber JTM', 30, true,  'Bilik kuliah serba guna untuk bengkel.'),
('r-3', 'Bilik Seminar A',       'Aras 2, Pusat Sumber JTM', 80, true,  'Dewan seminar serbaguna dengan kapasiti besar.'),
('r-4', 'Makmal Komputer MK-1',  'Aras 3, Pusat Sumber JTM', 25, true,  'Makmal komputer dengan 25 unit PC.'),
('r-5', 'Bilik Mesyuarat BM-1',  'Aras G, Pusat Sumber JTM', 15, true,  'Bilik mesyuarat eksekutif.'),
('r-6', 'Bilik Kuliah PS-3',     'Aras 1, Pusat Sumber JTM', 50, false, 'Bilik dalam penyelenggaraan.');

-- ============================================================
-- EQUIPMENT (8 items)
-- ============================================================
INSERT INTO equipment (id, equipment_name, quantity_available) VALUES
('e-1', 'Projektor HD',                  6),
('e-2', 'Mikrofon Tanpa Wayar',          8),
('e-3', 'Sistem PA',                     4),
('e-4', 'Papan Putih',                  10),
('e-5', 'Laptop',                        5),
('e-6', 'Capaian Internet (WiFi)',      99),
('e-7', 'Kamera Dokumen',                3),
('e-8', 'Pembesar Suara Mudah Alih',     4);

-- ============================================================
-- BOOKINGS (12 bookings with spread of statuses & times)
-- ============================================================
INSERT INTO bookings (id, user_id, room_id, applicant_name, phone_no, email, course_name, start_time, end_time, participant_count, status, approved_by, remarks, notes) VALUES
('b-1',  'u-u1', 'r-1', 'Kumar a/l Raju',          '017-5556677', 'kumar@jtm.gov.my', 'Kursus Asas Keselamatan Siber',        now()+interval '1 day',  now()+interval '1 day 3 hours',  35, 'approved',     'u-sup1', 'Diluluskan', 'Memerlukan projektor dan mikrofon.'),
('b-2',  'u-u2', 'r-3', 'Lim Mei Ling',            '018-2233445', 'mei@jtm.gov.my',   'Bengkel Analisis Data Penyelidikan',   now()+interval '2 days', now()+interval '2 days 3 hours', 60, 'approved',     'u-sup1', 'Diluluskan', 'Peserta ramai, sila sediakan sistem PA.'),
('b-3',  'u-u3', 'r-2', 'Abu Bakar bin Osman',     '019-7766554', 'abu@jtm.gov.my',   'Taklimat Pembangunan Kemahiran 2026',  now()+interval '3 days', now()+interval '3 days 2 hours', 28, 'pending',      null,     null,         ''),
('b-4',  'u-u4', 'r-4', 'Devi a/p Subramaniam',    '011-1234567', 'devi@jtm.gov.my',  'Latihan Pengaturcaraan Python',        now()+interval '4 days', now()+interval '4 days 4 hours', 20, 'pending',      null,     null,         'Setiap peserta memerlukan PC.'),
('b-5',  'u-u5', 'r-5', 'Rosli bin Che Hassan',    '014-8889990', 'rosli@jtm.gov.my', 'Mesyuarat Perancangan Strategik',      now()+interval '5 days', now()+interval '5 days 2 hours', 12, 'under_review', null,     null,         'Mesyuarat tertutup.'),
('b-6',  'u-u1', 'r-1', 'Kumar a/l Raju',          '017-5556677', 'kumar@jtm.gov.my', 'Kursus Pengurusan Projek',             now()-interval '3 days', now()-interval '3 days 3 hours', 32, 'completed',    'u-sup2', 'Diluluskan', ''),
('b-7',  'u-u2', 'r-3', 'Lim Mei Ling',            '018-2233445', 'mei@jtm.gov.my',   'Forum Pembangunan Modal Insan',        now()-interval '7 days', now()-interval '7 days 3 hours', 70, 'completed',    'u-sup1', 'Diluluskan', ''),
('b-8',  'u-u3', 'r-2', 'Abu Bakar bin Osman',     '019-7766554', 'abu@jtm.gov.my',   'Bengkel Penulisan Laporan',            now()-interval '10 days',now()-interval '10 days 2 hours',25, 'rejected',     'u-sup1', 'Bilik diperlukan untuk mesyuarat pengurusan.', ''),
('b-9',  'u-u4', 'r-4', 'Devi a/p Subramaniam',    '011-1234567', 'devi@jtm.gov.my',  'Latihan Microsoft Excel Lanjutan',     now()-interval '14 days',now()-interval '14 days 3 hours',22, 'cancelled',    null,     'Dibatalkan oleh pemohon', ''),
('b-10', 'u-u5', 'r-1', 'Rosli bin Che Hassan',    '014-8889990', 'rosli@jtm.gov.my', 'Taklimat Transformasi Digital',        now()+interval '7 days', now()+interval '7 days 2 hours', 38, 'pending',      null,     null,         'Dihadiri wakil dari semua bahagian.'),
('b-11', 'u-u1', 'r-3', 'Kumar a/l Raju',          '017-5556677', 'kumar@jtm.gov.my', 'Seminar Kepimpinan',                   now()+interval '8 days', now()+interval '8 days 3 hours', 75, 'approved',     'u-sup1', 'Diluluskan', ''),
('b-12', 'u-u4', 'r-2', 'Devi a/p Subramaniam',    '011-1234567', 'devi@jtm.gov.my',  'Kursus Kesedaran Cybersecurity',       now()-interval '1 day',  now()-interval '1 day 2 hours',  30, 'completed',    'u-sup2', 'Diluluskan', '');

-- ============================================================
-- BOOKING EQUIPMENT (junction)
-- ============================================================
INSERT INTO booking_equipment (booking_id, equipment_id, quantity) VALUES
('b-1','e-1',1),('b-1','e-3',1),
('b-2','e-1',1),('b-2','e-3',1),
('b-4','e-6',1),('b-4','e-4',1),
('b-6','e-1',1),('b-6','e-3',1),
('b-7','e-1',1),('b-7','e-3',1),
('b-11','e-1',1),('b-11','e-3',1),
('b-12','e-6',1),('b-12','e-4',1);

-- ============================================================
-- STATUS HISTORY (audit trail for each booking)
-- ============================================================
INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, remarks) VALUES
('b-1',null,'pending','u-u1','Tempahan dicipta'),
('b-1','pending','approved','u-sup1','Diluluskan'),
('b-2',null,'pending','u-u2','Tempahan dicipta'),
('b-2','pending','approved','u-sup1','Diluluskan'),
('b-3',null,'pending','u-u3','Tempahan dicipta'),
('b-4',null,'pending','u-u4','Tempahan dicipta'),
('b-5',null,'pending','u-u5','Tempahan dicipta'),
('b-5','pending','under_review','u-sup1','Disemak'),
('b-6',null,'pending','u-u1','Tempahan dicipta'),
('b-6','pending','approved','u-sup2','Diluluskan'),
('b-6','approved','completed','u-u1','Auto-complete: sesi tamat'),
('b-7',null,'pending','u-u2','Tempahan dicipta'),
('b-7','pending','approved','u-sup1','Diluluskan'),
('b-7','approved','completed','u-u2','Auto-complete: sesi tamat'),
('b-8',null,'pending','u-u3','Tempahan dicipta'),
('b-8','pending','rejected','u-sup1','Bilik diperlukan untuk mesyuarat pengurusan'),
('b-9',null,'pending','u-u4','Tempahan dicipta'),
('b-9','pending','cancelled','u-u4','Dibatalkan oleh pemohon'),
('b-10',null,'pending','u-u5','Tempahan dicipta'),
('b-11',null,'pending','u-u1','Tempahan dicipta'),
('b-11','pending','approved','u-sup1','Diluluskan'),
('b-12',null,'pending','u-u4','Tempahan dicipta'),
('b-12','pending','approved','u-sup2','Diluluskan'),
('b-12','approved','completed','u-u4','Auto-complete: sesi tamat');

-- ============================================================
-- BLACKOUT DATE (maintenance)
-- ============================================================
INSERT INTO blackout_dates (room_id, start_time, end_time, reason, created_by) VALUES
('r-6', now(), now()+interval '14 days', 'Penyelenggaraan penghawa dingin & sistem elektrik', 'u-sup1');

-- ============================================================
-- NOTIFICATIONS (sample)
-- ============================================================
INSERT INTO notifications (recipient_id, type, message, is_read, channel) VALUES
('u-u3',  'reminder',     'Peringatan: Tempahan "Taklimat Pembangunan Kemahiran 2026" akan berlangsung esok jam 10:00 pagi.', false, 'in_app'),
('u-u4',  'new_booking',  'Tempahan "Latihan Pengaturcaraan Python" sedang menunggu kelulusan Supervisor.',                false, 'in_app'),
('u-sup1','new_booking',  '2 permohonan tempahan baharu menunggu kelulusan anda.',                                          false, 'in_app'),
('u-u1',  'approved',     'Tempahan "Kursus Asas Keselamatan Siber" telah DILULUSKAN.',                                     true,  'both'),
('u-u3',  'rejected',     'Tempahan "Bengkel Penulisan Laporan" telah DITOLAK. Sebab: Bilik diperlukan untuk mesyuarat.',  false, 'both');

-- ============================================================
-- AUDIT LOGS (sample)
-- ============================================================
INSERT INTO audit_logs (actor_id, action, target_table, metadata) VALUES
('u-admin','SYSTEM_SEED',      'system',   '{"note":"Database seeded with dummy data"}'),
('u-sup1', 'APPROVED_BOOKING', 'bookings', '{"note":"Seed: approved Kursus Asas Keselamatan Siber"}');

-- ============================================================
-- Seed complete!
-- Demo login: admin@jtm.gov.my / supervisor@jtm.gov.my / kumar@jtm.gov.my
-- Password: JTM@pass2026
-- ============================================================
