import { db } from '@/lib/db'
import { requireAuth } from '@/lib/auth'
import { ok, fail, withErrorHandler } from '@/lib/api'

// GET /api/notifications — current user's notifications
export const GET = withErrorHandler(async (request: Request) => {
  const user = await requireAuth()
  const { searchParams } = new URL(request.url)
  const onlyUnread = searchParams.get('unread') === '1'

  const notifications = await db.notification.findMany({
    where: {
      recipientId: user.id,
      ...(onlyUnread ? { isRead: false } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { booking: { select: { id: true, courseName: true, room: { select: { roomName: true } } } } },
  })

  const unreadCount = await db.notification.count({
    where: { recipientId: user.id, isRead: false },
  })

  return ok({ notifications, unreadCount })
})
