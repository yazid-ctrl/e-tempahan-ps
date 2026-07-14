import { db } from '@/lib/db'
import { requireAuth, writeAuditLog, getClientIP, AuthError } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { checkRoomAvailability, isValidStatus } from '@/lib/booking-engine'
import { createNotification, notifySupervisors } from '@/lib/notifications'
import { z } from 'zod'

// GET /api/bookings/[id] — details with role-based access (PRD §11.2)
export const GET = withErrorHandler(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireAuth()
  const { id } = await params
  const booking = await db.booking.findUnique({
    where: { id },
    include: {
      room: true,
      user: { select: { id: true, fullName: true, email: true, phoneNo: true, bahagian: true } },
      approvedByRel: { select: { id: true, fullName: true } },
      equipment: { include: { equipment: true } },
      statusHistory: {
        include: { changedByRel: { select: { id: true, fullName: true } } },
        orderBy: { changedAt: 'asc' },
      },
    },
  })
  if (!booking) return fail('Tempahan tidak dijumpai.', 404)

  // RLS-equivalent: user only sees own bookings
  if (user.role === 'user' && booking.userId !== user.id) {
    throw new AuthError('Anda tiada kebenaran untuk melihat tempahan ini.', 403)
  }

  return ok({ booking })
})

const updateSchema = z.object({
  applicantName: z.string().min(3).optional(),
  phoneNo: z.string().min(1).optional(),
  email: z.string().email().optional(),
  courseName: z.string().min(1).optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  participantCount: z.number().int().nullable().optional(),
  notes: z.string().optional(),
  equipment: z.array(z.object({
    equipmentId: z.string(),
    quantity: z.number().int().positive(),
  })).optional(),
})

// PUT /api/bookings/[id] — update own pending booking (PRD §FR-1.4, §11.2)
export const PUT = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireAuth()
  const { id } = await params
  const body = await parseBody(request)
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return fail('Input tidak sah.', 422, parsed.error.issues)

  const booking = await db.booking.findUnique({ where: { id } })
  if (!booking) return fail('Tempahan tidak dijumpai.', 404)

  // RLS: user can only edit own booking AND only if status is pending/draft/under_review (returned)
  if (user.role === 'user') {
    if (booking.userId !== user.id) {
      throw new AuthError('Anda tiada kebenaran untuk mengubah tempahan ini.', 403)
    }
    if (!['pending', 'draft', 'under_review'].includes(booking.status)) {
      return fail('Tempahan hanya boleh diubah selagi status masih Pending/Draft/Under Review.', 422)
    }
  }

  // Re-check conflict if time/room changes — PRD §FR-3.4
  let newStart = booking.startTime
  let newEnd = booking.endTime
  if (parsed.data.startTime) newStart = new Date(parsed.data.startTime)
  if (parsed.data.endTime) newEnd = new Date(parsed.data.endTime)
  if (newStart >= newEnd) return fail('Masa mula mesti lebih awal daripada masa tamat.', 422)

  const conflict = await checkRoomAvailability({
    roomId: booking.roomId,
    startTime: newStart,
    endTime: newEnd,
    excludeBookingId: id,
    participantCount: parsed.data.participantCount ?? booking.participantCount,
  })
  if (conflict.hasConflict) {
    return fail('Pertindihan tempahan dikesan semasa kemas kini.', 409, { conflicts: conflict.conflicts })
  }
  if (conflict.capacityExceeded) {
    return fail('Bilangan peserta melebihi kapasiti bilik.', 409)
  }

  const { equipment, ...rest } = parsed.data
  const updated = await db.booking.update({
    where: { id },
    data: {
      ...rest,
      startTime: parsed.data.startTime ? newStart : undefined,
      endTime: parsed.data.endTime ? newEnd : undefined,
      status: booking.status === 'under_review' ? 'pending' : booking.status, // returned -> pending after edit
      equipment: equipment ? {
        deleteMany: {},
        create: equipment.map(e => ({ equipmentId: e.equipmentId, quantity: e.quantity })),
      } : undefined,
    },
    include: { room: true, equipment: { include: { equipment: true } } },
  })

  await db.bookingStatusHistory.create({
    data: {
      bookingId: id,
      oldStatus: booking.status,
      newStatus: updated.status,
      changedBy: user.id,
      remarks: 'Tempahan dikemas kini oleh pemohon',
    },
  })

  await writeAuditLog({
    actorId: user.id,
    action: 'UPDATE_BOOKING',
    targetTable: 'bookings',
    targetId: id,
    metadata: { old: booking, new: rest },
    ipAddress: getClientIP(request),
  })

  return ok({ booking: updated })
})
