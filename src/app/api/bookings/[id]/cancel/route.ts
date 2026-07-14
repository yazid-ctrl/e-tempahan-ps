import { db } from '@/lib/db'
import { requireAuth, writeAuditLog, getClientIP, AuthError } from '@/lib/auth'
import { ok, fail, withErrorHandler } from '@/lib/api'
import { createNotification, notifySupervisors } from '@/lib/notifications'

// POST /api/bookings/[id]/cancel — PRD §FR-1.4, §6 status #6
export const POST = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireAuth()
  const { id } = await params
  const booking = await db.booking.findUnique({ where: { id }, include: { room: true, user: true } })
  if (!booking) return fail('Tempahan tidak dijumpai.', 404)

  // RLS rules — PRD §11.2
  if (user.role === 'user') {
    if (booking.userId !== user.id) {
      throw new AuthError('Anda tiada kebenaran untuk membatalkan tempahan ini.', 403)
    }
    if (!['pending', 'under_review', 'approved'].includes(booking.status)) {
      return fail('Tempahan tidak boleh dibatalkan pada status semasa.', 422)
    }
  }
  // supervisor/administrator can cancel (override) any booking — PRD §4 Administrator override

  if (booking.status === 'cancelled') {
    return fail('Tempahan telah dibatalkan.', 422)
  }

  const updated = await db.booking.update({
    where: { id },
    data: { status: 'cancelled', remarks: `Dibatalkan oleh ${user.fullName} (${user.role})` },
  })

  await db.bookingStatusHistory.create({
    data: {
      bookingId: id,
      oldStatus: booking.status,
      newStatus: 'cancelled',
      changedBy: user.id,
      remarks: `Dibatalkan oleh ${user.role}`,
    },
  })

  // Notify original requester — PRD §7
  if (booking.userId !== user.id) {
    await createNotification({
      recipientId: booking.userId,
      bookingId: id,
      type: 'cancelled',
      message: `Tempahan anda untuk ${booking.room.roomName} (${booking.courseName}) telah dibatalkan oleh ${user.fullName} (${user.role}).`,
      channel: 'both',
    })
  } else {
    await notifySupervisors({
      bookingId: id,
      message: `Tempahan ${booking.room.roomName} (${booking.courseName}) telah dibatalkan oleh pemohon (${user.fullName}).`,
    })
  }

  await writeAuditLog({
    actorId: user.id,
    action: 'CANCEL_BOOKING',
    targetTable: 'bookings',
    targetId: id,
    metadata: { oldStatus: booking.status },
    ipAddress: getClientIP(request),
  })

  return ok({ booking: updated })
})
