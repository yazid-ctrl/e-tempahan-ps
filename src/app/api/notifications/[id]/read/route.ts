import { db } from '@/lib/db'
import { requireAuth, AuthError } from '@/lib/auth'
import { ok, fail, withErrorHandler } from '@/lib/api'

// PATCH /api/notifications/[id]/read — mark notification as read
export const PATCH = withErrorHandler(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireAuth()
  const { id } = await params
  const notification = await db.notification.findUnique({ where: { id } })
  if (!notification) return fail('Notifikasi tidak dijumpai.', 404)
  if (notification.recipientId !== user.id) {
    throw new AuthError('Anda tiada kebenaran untuk mengubah notifikasi ini.', 403)
  }
  const updated = await db.notification.update({ where: { id }, data: { isRead: true } })
  return ok({ notification: updated })
})
