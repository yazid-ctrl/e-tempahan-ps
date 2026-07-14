import { db } from '@/lib/db'
import { requireRole } from '@/lib/auth'
import { ok, fail, withErrorHandler } from '@/lib/api'
import { autoCompleteExpiredBookings } from '@/lib/booking-engine'

// GET /api/reports/utilization — PRD §FR-7.1 (supervisor/administrator)
export const GET = withErrorHandler(async (request: Request) => {
  await requireRole('supervisor', 'administrator')
  const { searchParams } = new URL(request.url)
  const fromStr = searchParams.get('from')
  const toStr = searchParams.get('to')

  // Auto-complete expired approved bookings first — PRD §6
  await autoCompleteExpiredBookings()

  let where: Record<string, unknown> = {}
  if (fromStr || toStr) {
    const from = fromStr ? new Date(fromStr) : undefined
    const to = toStr ? new Date(toStr) : undefined
    if ((from && isNaN(from.getTime())) || (to && isNaN(to.getTime()))) {
      return fail('Tarikh dari/hingga tidak sah.', 422)
    }
    where = {
      AND: [
        ...(from ? [{ startTime: { gte: from } }] : []),
        ...(to ? [{ endTime: { lte: to } }] : []),
      ],
    }
  }

  const bookings = await db.booking.findMany({
    where,
    include: {
      room: { select: { id: true, roomName: true, location: true, capacity: true } },
      user: { select: { id: true, fullName: true, bahagian: true } },
    },
    orderBy: { startTime: 'desc' },
    take: 1000,
  })

  // Aggregate by room
  const byRoom = new Map<string, {
    roomId: string
    roomName: string
    location: string
    capacity: number
    total: number
    approved: number
    pending: number
    rejected: number
    cancelled: number
    completed: number
    totalHours: number
  }>()

  for (const b of bookings) {
    const key = b.roomId
    if (!byRoom.has(key)) {
      byRoom.set(key, {
        roomId: b.roomId,
        roomName: b.room.roomName,
        location: b.room.location,
        capacity: b.room.capacity,
        total: 0,
        approved: 0,
        pending: 0,
        rejected: 0,
        cancelled: 0,
        completed: 0,
        totalHours: 0,
      })
    }
    const entry = byRoom.get(key)!
    entry.total++
    if (b.status === 'approved') entry.approved++
    if (b.status === 'pending' || b.status === 'under_review') entry.pending++
    if (b.status === 'rejected') entry.rejected++
    if (b.status === 'cancelled') entry.cancelled++
    if (b.status === 'completed') entry.completed++
    const hours = (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 3600000
    if (b.status === 'approved' || b.status === 'completed') {
      entry.totalHours += hours
    }
  }

  // Aggregate by bahagian
  const byBahagian = new Map<string, { bahagian: string; total: number }>()
  for (const b of bookings) {
    const bg = b.user.bahagian || 'Tidak dinyatakan'
    if (!byBahagian.has(bg)) byBahagian.set(bg, { bahagian: bg, total: 0 })
    byBahagian.get(bg)!.total++
  }

  // Status distribution
  const statusCounts = {
    draft: bookings.filter(b => b.status === 'draft').length,
    pending: bookings.filter(b => b.status === 'pending' || b.status === 'under_review').length,
    approved: bookings.filter(b => b.status === 'approved').length,
    rejected: bookings.filter(b => b.status === 'rejected').length,
    cancelled: bookings.filter(b => b.status === 'cancelled').length,
    completed: bookings.filter(b => b.status === 'completed').length,
  }

  return ok({
    summary: {
      totalBookings: bookings.length,
      statusCounts,
      rooms: Array.from(byRoom.values()),
      byBahagian: Array.from(byBahagian.values()),
    },
    bookings: bookings.map(b => ({
      id: b.id,
      applicantName: b.applicantName,
      courseName: b.courseName,
      roomName: b.room.roomName,
      location: b.room.location,
      bahagian: b.user.bahagian,
      startTime: b.startTime,
      endTime: b.endTime,
      status: b.status,
      participantCount: b.participantCount,
    })),
  })
})
