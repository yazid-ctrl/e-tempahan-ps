import { db } from '@/lib/db'
import { requireRole, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

const schema = z.object({
  equipmentName: z.string().min(1).optional(),
  quantityAvailable: z.number().int().min(0).optional(),
})

export const PUT = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireRole('administrator')
  const { id } = await params
  const body = await parseBody(request)
  const parsed = schema.safeParse(body)
  if (!parsed.success) return fail('Input tidak sah.', 422, parsed.error.issues)

  const existing = await db.equipment.findUnique({ where: { id } })
  if (!existing) return fail('Peralatan tidak dijumpai.', 404)

  const equipment = await db.equipment.update({ where: { id }, data: parsed.data })
  await writeAuditLog({
    actorId: user.id,
    action: 'UPDATE_EQUIPMENT',
    targetTable: 'equipment',
    targetId: id,
    metadata: { old: existing, new: parsed.data },
    ipAddress: getClientIP(request),
  })
  return ok({ equipment })
})

export const DELETE = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireRole('administrator')
  const { id } = await params
  const existing = await db.equipment.findUnique({ where: { id } })
  if (!existing) return fail('Peralatan tidak dijumpai.', 404)

  await db.equipment.delete({ where: { id } })
  await writeAuditLog({
    actorId: user.id,
    action: 'DELETE_EQUIPMENT',
    targetTable: 'equipment',
    targetId: id,
    ipAddress: getClientIP(request),
  })
  return ok({ message: 'Peralatan telah dipadam.' })
})
