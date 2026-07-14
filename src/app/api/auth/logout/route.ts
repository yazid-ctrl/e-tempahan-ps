import { clearSessionCookie, getCurrentUser, writeAuditLog, getClientIP } from '@/lib/auth'
import { ok, withErrorHandler } from '@/lib/api'

export const POST = withErrorHandler(async (request: Request) => {
  const user = await getCurrentUser()
  if (user) {
    await writeAuditLog({
      actorId: user.id,
      action: 'LOGOUT',
      targetTable: 'profiles',
      targetId: user.id,
      ipAddress: getClientIP(request),
    })
  }
  await clearSessionCookie()
  return ok({ message: 'Berjaya log keluar.' })
})
