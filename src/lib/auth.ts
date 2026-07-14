import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'
import { db } from './db'

const JWT_SECRET = process.env.JWT_SECRET || 'jtm-etempahan-secret-key-change-in-production-2026'
const COOKIE_NAME = 'jtm_session'
const TOKEN_EXPIRY = '24h'

export type Role = 'user' | 'supervisor' | 'administrator'

export interface SessionUser {
  id: string
  email: string
  fullName: string
  role: Role
  bahagian?: string | null
  phoneNo?: string | null
}

export interface JwtPayload {
  sub: string
  email: string
  role: Role
  name: string
  iat?: number
  exp?: number
}

// ============================================================
// Password hashing (bcrypt) — PRD §16 password complexity
// ============================================================
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(12)
  return bcrypt.hash(password, salt)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// Password complexity policy — PRD §16
// Min 8 chars, at least 1 uppercase, 1 lowercase, 1 number, 1 special char
export function validatePasswordComplexity(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Kata laluan mestilah sekurang-kurangnya 8 aksara.' }
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Kata laluan mesti mengandungi sekurang-kurangnya satu huruf besar.' }
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Kata laluan mesti mengandungi sekurang-kurangnya satu huruf kecil.' }
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Kata laluan mesti mengandungi sekurang-kurangnya satu nombor.' }
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return { valid: false, message: 'Kata laluan mesti mengandungi sekurang-kurangnya satu aksara khas.' }
  }
  return { valid: true }
}

// ============================================================
// Malaysian phone validation — PRD §5.2 (format 01X-XXXXXXX)
// ============================================================
export function validateMalaysianPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '')
  return /^01[0-9]{8,9}$/.test(cleaned)
}

// ============================================================
// JWT token create / verify
// ============================================================
export function createToken(user: SessionUser): string {
  const payload: JwtPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.fullName,
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY })
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload
  } catch {
    return null
  }
}

// ============================================================
// Session cookies (httpOnly, secure) — PRD §16 JWT-based auth
// ============================================================
export async function setSessionCookie(token: string) {
  const store = await cookies()
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24, // 24 hours
  })
}

export async function getSessionCookie(): Promise<string | undefined> {
  const store = await cookies()
  return store.get(COOKIE_NAME)?.value
}

export async function clearSessionCookie() {
  const store = await cookies()
  store.delete(COOKIE_NAME)
}

// ============================================================
// Get current authenticated user (server-side)
// ============================================================
export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = await getSessionCookie()
  if (!token) return null
  const payload = verifyToken(token)
  if (!payload) return null

  const profile = await db.profile.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, fullName: true, role: true, bahagian: true, phoneNo: true, isActive: true },
  })
  if (!profile || !profile.isActive) return null

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    role: profile.role as Role,
    bahagian: profile.bahagian,
    phoneNo: profile.phoneNo,
  }
}

// ============================================================
// Require auth + role — RBAC enforcement at API layer (PRD §FR-5.2)
// Equivalent of Supabase RLS, enforced in Next.js API routes.
// ============================================================
export async function requireAuth(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) {
    throw new AuthError('Tidak dibenarkan. Sila log masuk terlebih dahulu.', 401)
  }
  return user
}

export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireAuth()
  if (!roles.includes(user.role)) {
    throw new AuthError('Akses dinafikan. Anda tiada kebenaran untuk tindakan ini.', 403)
  }
  return user
}

// ============================================================
// Rate limiting — PRD §16 brute-force protection
// Account lockout after 5 failed attempts, 15 min lock
// ============================================================
const MAX_ATTEMPTS = 5
const LOCK_DURATION_MS = 15 * 60 * 1000

export async function handleFailedLogin(email: string) {
  const profile = await db.profile.findUnique({ where: { email } })
  if (!profile) return

  const attempts = profile.failedLoginAttempts + 1
  const lockedUntil = attempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_DURATION_MS) : profile.lockedUntil

  await db.profile.update({
    where: { email },
    data: { failedLoginAttempts: attempts, lockedUntil },
  })
}

export async function resetFailedLogin(userId: string) {
  await db.profile.update({
    where: { id: userId },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date() },
  })
}

export function isAccountLocked(profile: { lockedUntil: Date | null }): boolean {
  if (!profile.lockedUntil) return false
  return new Date(profile.lockedUntil) > new Date()
}

// ============================================================
// Custom auth error
// ============================================================
export class AuthError extends Error {
  statusCode: number
  constructor(message: string, statusCode: number = 401) {
    super(message)
    this.statusCode = statusCode
  }
}

// ============================================================
// Audit logging — PRD §FR-7.2, §10.8
// ============================================================
export async function writeAuditLog(params: {
  actorId?: string
  action: string
  targetTable: string
  targetId?: string
  metadata?: Record<string, unknown>
  ipAddress?: string
}) {
  await db.auditLog.create({
    data: {
      action: params.action,
      targetTable: params.targetTable,
      targetId: params.targetId || null,
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      ipAddress: params.ipAddress || null,
      ...(params.actorId ? { actor: { connect: { id: params.actorId } } } : {}),
    },
  })
}

// ============================================================
// Helpers
// ============================================================
export function getClientIP(request: Request): string | undefined {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return request.headers.get('x-real-ip') || undefined
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}
