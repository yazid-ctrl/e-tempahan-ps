import { db } from '@/lib/db'
import { requireRole, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler } from '@/lib/api'

// GET /api/users — administrator only (PRD §FR-5.3)
export const GET = withErrorHandler(async () => {
  await requireRole('administrator')
  const users = await db.profile.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      fullName: true,
      phoneNo: true,
      bahagian: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      _count: { select: { bookings: true } },
    },
  })
  return ok({ users })
})
