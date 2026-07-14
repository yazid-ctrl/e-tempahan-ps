import { db } from './db'

// ============================================================
// Notification Engine — PRD §7
// Creates in-app notifications + records email-sent ones.
// Realtime push handled by the socket.io mini-service polling DB,
// or direct emit via the shared realtime helper.
// ============================================================

export type NotificationType =
  | 'conflict'
  | 'room_full'
  | 'cancelled'
  | 'approved'
  | 'rejected'
  | 'reminder'
  | 'escalation'
  | 'new_booking'
  | 'returned'

export async function createNotification(params: {
  recipientId: string
  bookingId?: string
  type: NotificationType
  message: string
  channel?: 'in_app' | 'email' | 'both'
}) {
  const notification = await db.notification.create({
    data: {
      recipient: { connect: { id: params.recipientId } },
      ...(params.bookingId ? { booking: { connect: { id: params.bookingId } } } : {}),
      type: params.type,
      message: params.message,
      isRead: false,
      channel: params.channel || 'in_app',
    },
  })

  // Fire-and-forget realtime push (mini-service polls OR we hit a local hook).
  // We use a best-effort HTTP ping to the realtime service.
  try {
    await pushRealtimeEvent({
      recipientId: params.recipientId,
      type: 'notification',
      payload: notification,
    })
  } catch {
    // Non-critical; in-app notification is already persisted.
  }

  return notification
}

// ============================================================
// Notify all supervisors — PRD §7 (new booking pending approval)
// ============================================================
export async function notifySupervisors(params: {
  bookingId: string
  message: string
}) {
  const supervisors = await db.profile.findMany({
    where: { role: 'supervisor', isActive: true },
    select: { id: true },
  })
  for (const s of supervisors) {
    await createNotification({
      recipientId: s.id,
      bookingId: params.bookingId,
      type: 'new_booking',
      message: params.message,
      channel: 'both',
    })
  }
}

// ============================================================
// Realtime push to socket.io mini-service (best-effort)
// ============================================================
const REALTIME_SERVICE_URL = 'http://127.0.0.1:3003'

async function pushRealtimeEvent(event: {
  recipientId: string
  type: string
  payload: unknown
}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 2000)
  try {
    await fetch(`${REALTIME_SERVICE_URL}/emit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
      signal: controller.signal,
    })
  } finally {
    clearTimeout(timeout)
  }
}
