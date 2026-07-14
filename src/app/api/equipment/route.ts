import { db } from '@/lib/db'
import { requireRole, requireAuth, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

export const GET = withErrorHandler(async () => {
  await requireAuth()
  const equipment = await db.equipment.findMany({ orderBy: { equipmentName: 'asc' } })
  return ok({ equipment })
})

const equipmentSchema = z.object({
  equipmentName: z.string().min(1, 'Nama peralatan diperlukan.'),
  quantityAvailable: z.number().int().min(0, 'Kuantiti tidak boleh negatif.'),
})

export const POST = withErrorHandler(async (request: Request) => {
  const user = await requireRole('administrator')
  const body = await parseBody(request)
  const parsed = equipmentSchema.safeParse(body)
  if (!parsed.success) return fail('Input tidak sah.', 422, parsed.error.issues)

  const equipment = await db.equipment.create({ data: parsed.data })
  await writeAuditLog({
    actorId: user.id,
    action: 'CREATE_EQUIPMENT',
    targetTable: 'equipment',
    targetId: equipment.id,
    metadata: parsed.data,
    ipAddress: getClientIP(request),
  })
  return ok({ equipment }, 201)
})
