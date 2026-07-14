import { db } from './db'

// ============================================================
// Conflict Detection Engine — PRD §FR-3
// Checks for time overlap on same room for existing bookings.
// ============================================================

export interface ConflictCheckResult {
  hasConflict: boolean
  conflicts: Array<{
    id: string
    applicantName: string
    courseName: string
    startTime: Date
    endTime: Date
    status: string
  }>
  capacityExceeded: boolean
  roomCapacity: number
  requestedParticipants: number | null
  blackoutConflict: boolean
  blackoutReason?: string
}

/**
 * Check if a room is available for the given time range.
 * Considers: existing bookings (approved/pending/under_review) AND blackout dates.
 * PRD §FR-3.1, §FR-3.4
 */
export async function checkRoomAvailability(params: {
  roomId: string
  startTime: Date
  endTime: Date
  excludeBookingId?: string
  participantCount?: number | null
}): Promise<ConflictCheckResult> {
  const { roomId, startTime, endTime, excludeBookingId, participantCount } = params

  const room = await db.room.findUnique({ where: { id: roomId } })
  if (!room) {
    return {
      hasConflict: false,
      conflicts: [],
      capacityExceeded: false,
      roomCapacity: 0,
      requestedParticipants: participantCount ?? null,
      blackoutConflict: false,
    }
  }

  // 1. Check overlap with existing active bookings
  // Two ranges [A_start, A_end) and [B_start, B_end) overlap when
  // A_start < B_end AND B_start < A_end
  const conflictingBookings = await db.booking.findMany({
    where: {
      roomId,
      id: excludeBookingId ? { not: excludeBookingId } : undefined,
      status: { in: ['pending', 'under_review', 'approved'] },
      AND: [
        { startTime: { lt: endTime } },
        { endTime: { gt: startTime } },
      ],
    },
    select: {
      id: true,
      applicantName: true,
      courseName: true,
      startTime: true,
      endTime: true,
      status: true,
    },
  })

  // 2. Check blackout dates — PRD §FR-6.3
  const blackoutConflicts = await db.blackoutDate.findMany({
    where: {
      roomId,
      AND: [
        { startTime: { lt: endTime } },
        { endTime: { gt: startTime } },
      ],
    },
  })

  // 3. Capacity check — PRD §FR-3.3
  let capacityExceeded = false
  if (participantCount && participantCount > room.capacity) {
    capacityExceeded = true
  }

  return {
    hasConflict: conflictingBookings.length > 0,
    conflicts: conflictingBookings,
    capacityExceeded,
    roomCapacity: room.capacity,
    requestedParticipants: participantCount ?? null,
    blackoutConflict: blackoutConflicts.length > 0,
    blackoutReason: blackoutConflicts[0]?.reason,
  }
}

/**
 * Find alternative available rooms — PRD §FR-3.2
 * Suggests rooms that are free in the requested time slot with enough capacity.
 */
export async function findAlternativeRooms(params: {
  startTime: Date
  endTime: Date
  minCapacity?: number
  excludeRoomId?: string
}) {
  const { startTime, endTime, minCapacity = 0, excludeRoomId } = params

  const allActiveRooms = await db.room.findMany({
    where: {
      isActive: true,
      id: excludeRoomId ? { not: excludeRoomId } : undefined,
      capacity: { gte: minCapacity },
    },
  })

  const alternatives: Array<{ id: string; roomName: string; location: string; capacity: number }> = []

  for (const room of allActiveRooms) {
    const check = await checkRoomAvailability({
      roomId: room.id,
      startTime,
      endTime,
      participantCount: minCapacity,
    })
    if (!check.hasConflict && !check.blackoutConflict) {
      alternatives.push({
        id: room.id,
        roomName: room.roomName,
        location: room.location,
        capacity: room.capacity,
      })
    }
  }

  return alternatives
}

// ============================================================
// Booking status transitions — PRD §6 state machine
// ============================================================
const VALID_TRANSITIONS: Record<string, string[]> = {
  draft: ['pending', 'cancelled'],
  pending: ['under_review', 'approved', 'rejected', 'cancelled', 'draft'],
  under_review: ['approved', 'rejected', 'pending', 'cancelled'],
  approved: ['completed', 'cancelled'],
  rejected: ['cancelled'],
  cancelled: [],
  completed: [],
}

export function isValidTransition(from: string, to: string): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export function isValidStatus(status: string): boolean {
  return ['draft', 'pending', 'under_review', 'approved', 'rejected', 'cancelled', 'completed'].includes(status)
}

// ============================================================
// Auto-complete bookings whose end time has passed — PRD §6 status #7
// ============================================================
export async function autoCompleteExpiredBookings() {
  const now = new Date()
  const expired = await db.booking.findMany({
    where: {
      status: 'approved',
      endTime: { lt: now },
    },
    select: { id: true, userId: true },
  })

  for (const booking of expired) {
    await db.booking.update({
      where: { id: booking.id },
      data: { status: 'completed' },
    })
    await db.bookingStatusHistory.create({
      data: {
        bookingId: booking.id,
        oldStatus: 'approved',
        newStatus: 'completed',
        changedBy: booking.userId,
        remarks: 'Auto-complete: sesi telah tamat',
      },
    })
  }

  return expired.length
}
