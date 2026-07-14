import { db } from '@/lib/db'
import { requireRole, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { isValidTransition, checkRoomAvailability } from '@/lib/booking-engine'
import { createNotification, notifySupervisors } from '@/lib/notifications'
import { z } from 'zod'

const statusSchema = z.object({
  status: z.enum(['approved', 'rejected', 'under_review', 'pending']),
  remarks: z.string().optional(),
})

// PATCH /api/bookings/[id]/status — PRD §FR-4.2 (supervisor only)
export const PATCH = withErrorHandler(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireRole('supervisor', 'administrator')
  const { id } = await params
  const body = await parseBody(request)
  const parsed = statusSchema.safeParse(body)
  if (!parsed.success) return fail('Input tidak sah.', 422, parsed.error.issues)

  const { status: newStatus, remarks } = parsed.data
  const booking = await db.booking.findUnique({
    where: { id },
    include: { room: true, user: true },
  })
  if (!booking) return fail('Tempahan tidak dijumpai.', 404)

  if (!isValidTransition(booking.status, newStatus)) {
    return fail(`Peralihan status dari "${booking.status}" ke "${newStatus}" tidak dibenarkan.`, 422)
  }

  // Re-validate conflict before approval — PRD §FR-3.4
  if (newStatus === 'approved') {
    const conflict = await checkRoomAvailability({
      roomId: booking.roomId,
      startTime: booking.startTime,
      endTime: booking.endTime,
      excludeBookingId: id,
      participantCount: booking.participantCount,
    })
    if (conflict.hasConflict) {
      return fail('Pertindihan dikesan semasa kelulusan. Tempahan lain telah diluluskan untuk slot ini.', 409, { conflicts: conflict.conflicts })
    }
    if (conflict.blackoutConflict) {
      return fail('Bilik berkenaan kini berstatus blackout (penyelenggaraan).', 409)
    }
  }

  // Re-validate conflict when moving back to pending (return for edit)
  if (newStatus === 'pending' && booking.status === 'under_review') {
    // returning to pending; will re-check on resubmit. OK.
  }

  const updated = await db.booking.update({
    where: { id },
    data: {
      status: newStatus,
      ...(newStatus === 'approved' || newStatus === 'rejected'
        ? { approvedByRel: { connect: { id: user.id } } }
        : {}),
      remarks: remarks ?? booking.remarks,
    },
  })

  await db.bookingStatusHistory.create({
    data: {
      booking: { connect: { id } },
      oldStatus: booking.status,
      newStatus,
      changedBy: user.id,
      remarks: remarks || null,
    },
  })

  // Notifications — PRD §7
  const roomLabel = booking.room.roomName
  const statusLabel =
    newStatus === 'approved' ? 'Diluluskan' :
    newStatus === 'rejected' ? 'Ditolak' :
    newStatus === 'under_review' ? 'Disemak' : 'Menunggu semakan semula'

  await createNotification({
    recipientId: booking.userId,
    bookingId: id,
    type: newStatus === 'approved' ? 'approved' : newStatus === 'rejected' ? 'rejected' : 'returned',
    message:
      newStatus === 'approved'
        ? `Tempahan anda untuk ${roomLabel} (${booking.courseName}) telah DILULUSKAN.${remarks ? ` Catatan: ${remarks}` : ''}`
        : newStatus === 'rejected'
        ? `Tempahan anda untuk ${roomLabel} (${booking.courseName}) telah DITOLAK.${remarks ? ` Sebab: ${remarks}` : ''}`
        : `Tempahan anda untuk ${roomLabel} (${booking.courseName}) telah dikembalikan untuk pindaan.${remarks ? ` Catatan: ${remarks}` : ''}`,
    channel: 'both',
  })

  // If rejected/cancelled, also notify other supervisors if any
  if (newStatus === 'rejected') {
    await notifySupervisors({
      bookingId: id,
      message: `Tempahan ${roomLabel} (${booking.courseName}) telah ditolak oleh ${user.fullName}.`,
    })
  }

  await writeAuditLog({
    actorId: user.id,
    action: `${newStatus.toUpperCase()}_BOOKING`,
    targetTable: 'bookings',
    targetId: id,
    metadata: { oldStatus: booking.status, newStatus, remarks },
    ipAddress: getClientIP(request),
  })

  return ok({ booking: updated })
})
