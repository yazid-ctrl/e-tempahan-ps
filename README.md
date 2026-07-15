# e-Tempahan PS-JTM

**Sistem Tempahan Bilik Kuliah Pusat Sumber** — Resource Centre Lecture Room Booking System for Jabatan Tenaga Manusia (JTM), Malaysia.

Built per Product Requirements Document (PRD) v1.0 with modern glassmorphism UI, role-based access control (RBAC), real-time conflict detection, and full audit trail.

---

## 🏛️ About

The Pusat Sumber JTM manages shared lecture rooms used by multiple departments and training programs. This system replaces the manual booking process (paper forms, email, Excel) with a cloud-based application featuring:

- **Online room booking** with automatic conflict & capacity detection
- **Multi-level approval workflow** (User → Supervisor → Approved/Rejected)
- **Real-time notifications** (in-app + email) for booking status changes
- **Role-based access control** (User, Supervisor, Administrator)
- **Utilization reports & audit logs** with CSV export
- **Glassmorphism UI** in Bahasa Melayu (Malay language)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) + TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui (New York) |
| Database | Supabase PostgreSQL + Prisma ORM |
| Auth | Custom JWT + bcrypt (httpOnly cookies) |
| Realtime | Socket.io mini-service |
| Charts | Recharts |
| Deployment | Netlify |

---

## 👥 User Roles (RBAC)

| Role | Description | Key Permissions |
|------|-------------|-----------------|
| **User** | Kakitangan JTM | Create bookings, view/edit/cancel own (Pending only), receive notifications |
| **Supervisor** | Ketua Bahagian Pusat Sumber | Approve/Reject/Return bookings, set blackout dates, view all pending |
| **Administrator** | Pentadbir Sistem IT | Manage rooms, equipment, users & roles, view reports & audit logs, override bookings |

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 20+ / Bun
- A Supabase project (or any PostgreSQL database)

### 1. Clone & install
```bash
git clone https://github.com/yazid-ctrl/e-tempahan-ps.git
cd e-tempahan-ps
bun install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

### 3. Set up the database
Run the SQL files in `supabase/` via the Supabase SQL Editor:
1. `supabase/migration.sql` — Creates all 9 tables with constraints & indexes
2. `supabase/seed.sql` — Seeds dummy data (users, rooms, bookings, etc.)
3. `supabase/rls.sql` — Enables Row-Level Security policies (PRD §11.2)

Or via Prisma (if your network allows direct PostgreSQL access):
```bash
bun run db:push      # Create schema
bun run db:generate  # Generate Prisma client
bun run scripts/seed.ts  # Seed dummy data
```

### 4. Run the development server
```bash
bun run dev
```
App runs on `http://localhost:3000`

### 5. Start the realtime service (optional, for live notifications)
```bash
cd mini-services/realtime
bun install
bun run dev
```
Realtime service runs on port 3003.

---

## 🔑 Demo Accounts

After seeding, log in with these accounts (password: `JTM@pass2026`):

| Role | Email |
|------|-------|
| Administrator | `admin@jtm.gov.my` |
| Supervisor | `supervisor@jtm.gov.my` |
| User | `kumar@jtm.gov.my` |

---

## 📁 Project Structure

```
├── prisma/
│   └── schema.prisma          # Database schema (8 models)
├── supabase/
│   ├── migration.sql          # Table creation SQL
│   ├── seed.sql               # Dummy data SQL
│   └── rls.sql                # Row-Level Security policies
├── src/
│   ├── app/
│   │   ├── api/               # 16 API route handlers
│   │   ├── page.tsx           # Main SPA entry (view router)
│   │   ├── layout.tsx         # Root layout with theme provider
│   │   └── globals.css        # Glassmorphism theme
│   ├── components/
│   │   ├── app/
│   │   │   ├── views/         # 13 view components
│   │   │   ├── dashboard-shell.tsx
│   │   │   ├── login-view.tsx
│   │   │   └── notification-bell.tsx
│   │   └── ui/                # shadcn/ui components
│   ├── lib/
│   │   ├── auth.ts            # JWT, bcrypt, RBAC, rate-limiting
│   │   ├── booking-engine.ts  # Conflict detection, status transitions
│   │   ├── notifications.ts   # Notification engine
│   │   ├── api.ts             # API response helpers
│   │   ├── api-client.ts      # Typed frontend API client
│   │   ├── db.ts              # Prisma client
│   │   └── format.ts          # Date/status/CSV helpers
│   └── stores/
│       └── app-store.ts       # Zustand store (auth, views, realtime)
├── mini-services/
│   └── realtime/              # Socket.io notification service (port 3003)
├── scripts/
│   └── seed.ts                # TypeScript seed script
├── netlify.toml               # Netlify deployment config
└── .env.example               # Environment variable template
```

---

## 🔒 Security Features

- **JWT authentication** with httpOnly, secure cookies
- **bcrypt password hashing** (salt rounds 12)
- **Password complexity policy** — min 8 chars with uppercase, lowercase, number & special char
- **Account lockout** after 5 failed login attempts (15-min cooldown)
- **RBAC enforced at API layer** (RLS-equivalent) on every endpoint
- **Audit logging** of all critical actions
- **Input validation** (Zod schemas) on all API inputs
- **Row-Level Security** at database level (Supabase PostgreSQL)
- **PDPA 2010 compliance** — restricted data access by role
- **Security headers** (X-Frame-Options, HSTS, etc.) via netlify.toml

---

## 📊 Functional Requirements (PRD Compliance)

| FR | Description | Status |
|----|-------------|--------|
| FR-1 | Booking module with room list & availability calendar | ✅ |
| FR-2 | Complete booking form (name, phone, email, course, time, equipment) | ✅ |
| FR-3 | Conflict detection engine (overlap + capacity + blackout) with alternatives | ✅ |
| FR-4 | Approval workflow (7 statuses + Return for Edit) with re-validation | ✅ |
| FR-5 | RBAC at database level | ✅ |
| FR-6 | Master data management (rooms, equipment, blackout dates) | ✅ |
| FR-7 | Utilization reports + audit trail with CSV export | ✅ |

---

## ☁️ Deployment (Netlify)

1. Push this repo to GitHub
2. Go to [Netlify](https://app.netlify.com) → **Add new site** → **Import from Git**
3. Select this repository
4. Set environment variables in Netlify dashboard:
   - `DATABASE_URL` — your Supabase connection string
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your Supabase publishable key
   - `JWT_SECRET` — a strong random string
5. Deploy — Netlify auto-builds using `netlify.toml`

---

## 📝 License

This project is classified **SULIT (Confidential)** — for internal JTM use only.

© 2026 Jabatan Tenaga Manusia (JTM), Kementerian Sumber Manusia Malaysia.
