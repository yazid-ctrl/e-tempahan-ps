import { db } from '@/lib/db'
import { requireRole, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

const updateSchema = z.object({
  fullName: z.string().min(3).optional(),
  phoneNo: z.string().optional(),
  bahagian: z.string().optional(),
  isActive: z.boolean().optional(),
})

export const PUT = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const admin = await requireRole('administrator')
  const { id } = await params
  const body = await parseBody(request)
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return fail('Input tidak sah.', 422, parsed.error.issues)

  const existing = await db.profile.findUnique({ where: { id } })
  if (!existing) return fail('Pengguna tidak dijumpai.', 404)

  const updated = await db.profile.update({ where: { id }, data: parsed.data })
  await writeAuditLog({
    actorId: admin.id,
    action: 'UPDATE_USER',
    targetTable: 'profiles',
    targetId: id,
    metadata: { old: { fullName: existing.fullName, isActive: existing.isActive }, new: parsed.data },
    ipAddress: getClientIP(request),
  })
  return ok({ user: updated })
})
