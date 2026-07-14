import { db } from '@/lib/db'
import { requireAuth, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { checkRoomAvailability } from '@/lib/booking-engine'
import { createNotification, notifySupervisors } from '@/lib/notifications'
import { z } from 'zod'

const bookingSchema = z.object({
  roomId: z.string().min(1, 'Bilik diperlukan.'),
  applicantName: z.string().min(3, 'Nama pemohon diperlukan.'),
  phoneNo: z.string().min(1, 'No. telefon diperlukan.'),
  email: z.string().email('E-mel tidak sah.'),
  courseName: z.string().min(1, 'Nama kursus diperlukan.'),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  participantCount: z.number().int().nullable().optional(),
  notes: z.string().optional(),
  equipment: z.array(z.object({
    equipmentId: z.string(),
    quantity: z.number().int().positive(),
  })).optional(),
})

// GET /api/bookings — role-scoped list (PRD §11.2 RLS equivalent)
//   user: own bookings only
//   supervisor/administrator: all bookings
export const GET = withErrorHandler(async (request: Request) => {
  const user = await requireAuth()
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const scope = searchParams.get('scope') // 'mine' | 'all'

  let where: Record<string, unknown> = {}
  if (user.role === 'user' || scope === 'mine') {
    where = { userId: user.id }
  }
  if (status) {
    where = { ...where, status }
  }

  const bookings = await db.booking.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      room: { select: { id: true, roomName: true, location: true, capacity: true } },
      equipment: { include: { equipment: true } },
    },
    take: 200,
  })

  return ok({ bookings })
})

// POST /api/bookings — create booking with conflict detection (PRD §FR-1, §FR-3)
export const POST = withErrorHandler(async (request: Request) => {
  const user = await requireAuth()
  const body = await parseBody(request)
  const parsed = bookingSchema.safeParse(body)
  if (!parsed.success) return fail('Input tidak sah.', 422, parsed.error.issues)

  const { roomId, applicantName, phoneNo, email, courseName, startTime, endTime, participantCount, notes, equipment } = parsed.data
  const start = new Date(startTime)
  const end = new Date(endTime)

  if (isNaN(start.getTime()) || isNaN(end.getTime())) return fail('Tarikh/masa tidak sah.', 422)
  if (start >= end) return fail('Masa mula mesti lebih awal daripada masa tamat.', 422)
  if (start < new Date()) return fail('Masa tempahan tidak boleh lepas.', 422)

  const room = await db.room.findUnique({ where: { id: roomId } })
  if (!room || !room.isActive) return fail('Bilik tidak sah atau tidak aktif.', 422)

  // Conflict check — PRD §FR-3.1, §FR-3.3
  const conflict = await checkRoomAvailability({
    roomId,
    startTime: start,
    endTime: end,
    participantCount: participantCount ?? null,
  })

  if (conflict.hasConflict) {
    await createNotification({
      recipientId: user.id,
      type: 'conflict',
      message: `Pertindihan tempahan dikesan untuk ${room.roomName} pada ${start.toLocaleString('ms-MY')}.`,
      channel: 'in_app',
    })
    return fail('Pertindihan tempahan dikesan. Sila pilih slot/masa lain.', 409, { conflicts: conflict.conflicts, alternatives: [] })
  }

  if (conflict.blackoutConflict) {
    return fail(`Bilik tidak tersedia: ${conflict.blackoutReason || 'penyelenggaraan'}.`, 409)
  }

  if (conflict.capacityExceeded) {
    await createNotification({
      recipientId: user.id,
      type: 'room_full',
      message: `Bilangan peserta (${participantCount}) melebihi kapasiti bilik ${room.roomName} (${room.capacity}).`,
      channel: 'in_app',
    })
    return fail(`Bilik penuh. Kapasiti maksimum: ${room.capacity} peserta.`, 409)
  }

  // Validate equipment quantities
  if (equipment && equipment.length > 0) {
    for (const eq of equipment) {
      const dbEq = await db.equipment.findUnique({ where: { id: eq.equipmentId } })
      if (!dbEq) return fail('Peralatan tidak sah.', 422)
      if (eq.quantity > dbEq.quantityAvailable) {
        return fail(`Kuantiti ${dbEq.equipmentName} melebihi stok (${dbEq.quantityAvailable}).`, 422)
      }
    }
  }

  // Create booking with status 'pending' — PRD §FR-4.1
  const booking = await db.booking.create({
    data: {
      userId: user.id,
      roomId,
      applicantName,
      phoneNo,
      email,
      courseName,
      startTime: start,
      endTime: end,
      participantCount: participantCount ?? null,
      status: 'pending',
      notes: notes || null,
      equipment: equipment && equipment.length > 0 ? {
        create: equipment.map(e => ({ equipmentId: e.equipmentId, quantity: e.quantity })),
      } : undefined,
    },
    include: { room: true, equipment: { include: { equipment: true } } },
  })

  // Status history — PRD §FR-1.5
  await db.bookingStatusHistory.create({
    data: {
      bookingId: booking.id,
      oldStatus: null,
      newStatus: 'pending',
      changedBy: user.id,
      remarks: 'Tempahan dicipta',
    },
  })

  // Notify supervisors — PRD §7 (new booking pending approval)
  await notifySupervisors({
    bookingId: booking.id,
    message: `Permohonan tempahan baharu: ${room.roomName} untuk "${courseName}" oleh ${applicantName} menunggu kelulusan.`,
  })

  await writeAuditLog({
    actorId: user.id,
    action: 'CREATE_BOOKING',
    targetTable: 'bookings',
    targetId: booking.id,
    metadata: { roomId, courseName, startTime: start, endTime: end },
    ipAddress: getClientIP(request),
  })

  return ok({ booking }, 201)
})
