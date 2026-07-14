import { db } from '@/lib/db'
import { requireRole, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

const roomUpdateSchema = z.object({
  roomName: z.string().min(1).optional(),
  location: z.string().min(1).optional(),
  capacity: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
  imageUrl: z.string().optional(),
  description: z.string().optional(),
})

export const PUT = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireRole('administrator')
  const { id } = await params
  const body = await parseBody(request)
  const parsed = roomUpdateSchema.safeParse(body)
  if (!parsed.success) {
    return fail('Input tidak sah.', 422, parsed.error.issues)
  }
  const existing = await db.room.findUnique({ where: { id } })
  if (!existing) return fail('Bilik tidak dijumpai.', 404)

  const room = await db.room.update({ where: { id }, data: parsed.data })
  await writeAuditLog({
    actorId: user.id,
    action: 'UPDATE_ROOM',
    targetTable: 'rooms',
    targetId: id,
    metadata: { old: existing, new: parsed.data },
    ipAddress: getClientIP(request),
  })
  return ok({ room })
})

export const DELETE = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireRole('administrator')
  const { id } = await params
  const existing = await db.room.findUnique({ where: { id } })
  if (!existing) return fail('Bilik tidak dijumpai.', 404)

  // Soft delete: deactivate instead of hard delete to preserve booking history
  await db.room.update({ where: { id }, data: { isActive: false } })
  await writeAuditLog({
    actorId: user.id,
    action: 'DEACTIVATE_ROOM',
    targetTable: 'rooms',
    targetId: id,
    ipAddress: getClientIP(request),
  })
  return ok({ message: 'Bilik telah dinyahaktifkan.' })
})
