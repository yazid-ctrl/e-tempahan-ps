import { db } from '@/lib/db'
import { requireRole, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

const roleSchema = z.object({
  role: z.enum(['user', 'supervisor', 'administrator']),
})

// PATCH /api/users/[id]/role — PRD §FR-5.3
export const PATCH = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const admin = await requireRole('administrator')
  const { id } = await params
  const body = await parseBody(request)
  const parsed = roleSchema.safeParse(body)
  if (!parsed.success) return fail('Peranan tidak sah.', 422, parsed.error.issues)

  const existing = await db.profile.findUnique({ where: { id } })
  if (!existing) return fail('Pengguna tidak dijumpai.', 404)

  // Prevent admin from demoting themselves (lockout protection)
  if (admin.id === id && parsed.data.role !== 'administrator') {
    return fail('Anda tidak boleh menurunkan peranan akaun sendiri.', 422)
  }

  const updated = await db.profile.update({ where: { id }, data: { role: parsed.data.role } })
  await writeAuditLog({
    actorId: admin.id,
    action: 'CHANGE_ROLE',
    targetTable: 'profiles',
    targetId: id,
    metadata: { oldRole: existing.role, newRole: parsed.data.role },
    ipAddress: getClientIP(request),
  })
  return ok({ user: updated })
})
