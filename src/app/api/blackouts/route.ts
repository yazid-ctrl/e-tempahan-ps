import { db } from '@/lib/db'
import { requireRole, requireAuth, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

export const GET = withErrorHandler(async (request: Request) => {
  await requireAuth()
  const { searchParams } = new URL(request.url)
  const roomId = searchParams.get('roomId')
  const blackouts = await db.blackoutDate.findMany({
    where: roomId ? { roomId } : {},
    orderBy: { startTime: 'desc' },
    take: 100,
    include: { room: { select: { id: true, roomName: true, location: true } } },
  })
  return ok({ blackouts })
})

const schema = z.object({
  roomId: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  reason: z.string().min(1, 'Sebab diperlukan.'),
})

// POST /api/blackouts — supervisor/administrator (PRD §FR-6.3)
export const POST = withErrorHandler(async (request: Request) => {
  const user = await requireRole('supervisor', 'administrator')
  const body = await parseBody(request)
  const parsed = schema.safeParse(body)
  if (!parsed.success) return fail('Input tidak sah.', 422, parsed.error.issues)

  const start = new Date(parsed.data.startTime)
  const end = new Date(parsed.data.endTime)
  if (start >= end) return fail('Masa mula mesti lebih awal daripada masa tamat.', 422)

  const blackout = await db.blackoutDate.create({
    data: {
      roomId: parsed.data.roomId,
      startTime: start,
      endTime: end,
      reason: parsed.data.reason,
      createdBy: user.id,
    },
    include: { room: true },
  })

  await writeAuditLog({
    actorId: user.id,
    action: 'CREATE_BLACKOUT',
    targetTable: 'blackout_dates',
    targetId: blackout.id,
    metadata: parsed.data,
    ipAddress: getClientIP(request),
  })

  return ok({ blackout }, 201)
})
