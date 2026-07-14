import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { checkRoomAvailability, findAlternativeRooms } from '@/lib/booking-engine'
import { z } from 'zod'

const schema = z.object({
  roomId: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  excludeBookingId: z.string().optional(),
  participantCount: z.number().int().nullable().optional(),
})

// POST /api/check-availability — PRD §FR-3 conflict detection
export const POST = withErrorHandler(async (request: Request) => {
  await requireAuth()
  const body = await parseBody(request)
  const parsed = schema.safeParse(body)
  if (!parsed.success) return fail('Input tidak sah.', 422, parsed.error.issues)

  const { roomId, startTime, endTime, excludeBookingId, participantCount } = parsed.data
  const start = new Date(startTime)
  const end = new Date(endTime)

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return fail('Tarikh/masa tidak sah.', 422)
  }
  if (start >= end) {
    return fail('Masa mula mesti lebih awal daripada masa tamat.', 422)
  }

  const result = await checkRoomAvailability({
    roomId,
    startTime: start,
    endTime: end,
    excludeBookingId,
    participantCount: participantCount ?? null,
  })

  // Suggest alternatives if conflict — PRD §FR-3.2
  let alternatives: Array<{ id: string; roomName: string; location: string; capacity: number }> = []
  if (result.hasConflict || result.capacityExceeded || result.blackoutConflict) {
    alternatives = await findAlternativeRooms({
      startTime: start,
      endTime: end,
      minCapacity: participantCount ?? 0,
      excludeRoomId: roomId,
    })
  }

  return ok({ ...result, alternatives })
})

// GET /api/check-availability?roomId=...&date=... — calendar day view
export const GET = withErrorHandler(async (request: Request) => {
  await requireAuth()
  const { searchParams } = new URL(request.url)
  const roomId = searchParams.get('roomId')
  const dateStr = searchParams.get('date')
  if (!roomId || !dateStr) return fail('roomId dan date diperlukan.', 422)

  const date = new Date(dateStr)
  if (isNaN(date.getTime())) return fail('Tarikh tidak sah.', 422)

  const startOfDay = new Date(date)
  startOfDay.setHours(0, 0, 0, 0)
  const endOfDay = new Date(date)
  endOfDay.setHours(23, 59, 59, 999)

  const bookings = await db.booking.findMany({
    where: {
      roomId,
      status: { in: ['pending', 'under_review', 'approved'] },
      AND: [
        { startTime: { lt: endOfDay } },
        { endTime: { gt: startOfDay } },
      ],
    },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      status: true,
      courseName: true,
      applicantName: true,
    },
    orderBy: { startTime: 'asc' },
  })

  const blackouts = await db.blackoutDate.findMany({
    where: {
      roomId,
      AND: [
        { startTime: { lt: endOfDay } },
        { endTime: { gt: startOfDay } },
      ],
    },
    select: { id: true, startTime: true, endTime: true, reason: true },
  })

  return ok({ bookings, blackouts })
})
