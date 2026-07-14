import { db } from '@/lib/db'
import { requireRole, requireAuth, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

// GET /api/rooms — all authenticated users can list rooms (PRD §11.2)
export const GET = withErrorHandler(async () => {
  await requireAuth()
  const rooms = await db.room.findMany({
    orderBy: { roomName: 'asc' },
    include: { _count: { select: { bookings: true } } },
  })
  return ok({ rooms })
})

const roomSchema = z.object({
  roomName: z.string().min(1, 'Nama bilik diperlukan.'),
  location: z.string().min(1, 'Lokasi diperlukan.'),
  capacity: z.number().int().positive('Kapasiti mesti nombor positif.'),
  isActive: z.boolean().default(true),
  imageUrl: z.string().optional(),
  description: z.string().optional(),
})

// POST /api/rooms — administrator only (PRD §FR-6.1)
export const POST = withErrorHandler(async (request: Request) => {
  const user = await requireRole('administrator')
  const body = await parseBody(request)
  const parsed = roomSchema.safeParse(body)
  if (!parsed.success) {
    return fail('Input tidak sah.', 422, parsed.error.issues)
  }
  const room = await db.room.create({ data: parsed.data })
  await writeAuditLog({
    actorId: user.id,
    action: 'CREATE_ROOM',
    targetTable: 'rooms',
    targetId: room.id,
    metadata: parsed.data,
    ipAddress: getClientIP(request),
  })
  return ok({ room }, 201)
})
