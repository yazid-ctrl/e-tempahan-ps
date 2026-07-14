import { getCurrentUser } from '@/lib/auth'
import { ok, fail, withErrorHandler } from '@/lib/api'

export const GET = withErrorHandler(async () => {
  const user = await getCurrentUser()
  if (!user) {
    return fail('Tidak log masuk.', 401)
  }
  return ok({ user })
})
