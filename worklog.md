# Worklog — e-Tempahan PS-JTM

---
Task ID: 1-9 (main build)
Agent: Z.ai Code (main)
Task: Build Sistem Tempahan Bilik Kuliah Pusat Sumber (e-Tempahan PS-JTM) for Jabatan Tenaga Manusia (JTM) per uploaded PRD, with glassmorphism UI, security, dummy data.

Work Log:
- Extracted & analyzed PRD (26 pages) — 3 RBAC roles, booking workflow (7 statuses), conflict detection, notifications, master data, reports, audit logs, security (PDPA, RLS-equivalent, rate limiting, password complexity).
- Adapted PRD's Supabase+Netlify stack to project's Next.js 16 + Prisma/SQLite stack, preserving all functional requirements.
- Prisma schema: 8 models (Profile, Room, Equipment, Booking, BookingEquipment, BookingStatusHistory, BlackoutDate, Notification, AuditLog).
- Security lib (src/lib/auth.ts): bcrypt password hashing, JWT (httpOnly cookies), password complexity policy (8+ chars, upper/lower/number/special), Malaysian phone validation, account lockout after 5 failed attempts (15-min), audit logging, RBAC enforcement (requireRole) at API layer = RLS-equivalent.
- Booking engine (src/lib/booking-engine.ts): conflict detection (time overlap), capacity check, blackout check, alternative room suggestions, status transition validation, auto-complete expired bookings.
- Notifications (src/lib/notifications.ts): in-app + email-channel records, notifySupervisors helper, realtime push to socket.io service.
- 16 API routes: auth (login/register/logout/me), bookings (CRUD + status + cancel), rooms (CRUD), equipment (CRUD), users (list/update/role), check-availability, notifications, reports (utilization/audit), blackouts.
- Realtime socket.io mini-service (mini-services/realtime, port 3003) with /emit endpoint + user-room broadcasting.
- Seed script: 8 users (1 admin, 2 supervisors, 5 users), 6 rooms, 8 equipment, 12 bookings (spread of statuses/times), 1 blackout, 5 notifications, 2 audit logs. Demo password: JTM@pass2026.
- Frontend: glassmorphism theme (teal/emerald palette, no indigo/blue), Bahasa Melayu primary language.
- 13 views: login, user dashboard, booking form (live conflict detection + alternatives), my bookings, calendar, supervisor queue, booking details (approve/reject/return/cancel with status history timeline), admin rooms/equipment/users/blackouts, notifications center, reports (charts + CSV export), audit log (CSV export).
- Fixed Prisma 6 nullable-FK checked-input issue (actorId, bookingId, approvedBy → use relation connect).
- ESLint passes (0 errors). Dev server runs on port 3000.

Stage Summary:
- All PRD functional requirements (FR-1 through FR-7) implemented.
- Verified end-to-end via Agent Browser: login, dashboard, booking form, calendar, supervisor queue, admin rooms, reports, audit — all render with no 500 errors.
- Verified booking flow via API: login → availability check (no conflict) → create booking (status pending) → success.
- All APIs return 200/401/422 (no 500s).
- Demo accounts: admin@jtm.gov.my, supervisor@jtm.gov.my, kumar@jtm.gov.my (password: JTM@pass2026).
