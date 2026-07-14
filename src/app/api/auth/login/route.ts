import { db } from '@/lib/db'
import {
  verifyPassword,
  createToken,
  setSessionCookie,
  handleFailedLogin,
  resetFailedLogin,
  isAccountLocked,
  writeAuditLog,
  getClientIP,
} from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email('E-mel tidak sah.'),
  password: z.string().min(1, 'Kata laluan diperlukan.'),
})

export const POST = withErrorHandler(async (request: Request) => {
  const body = await parseBody(request)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return fail('Input tidak sah.', 422, parsed.error.issues)
  }
  const { email, password } = parsed.data
  const ip = getClientIP(request)

  const profile = await db.profile.findUnique({ where: { email: email.toLowerCase() } })
  if (!profile) {
    return fail('E-mel atau kata laluan tidak sah.', 401)
  }

  if (!profile.isActive) {
    return fail('Akaun anda telah dinyahaktifkan. Sila hubungi pentadbir sistem.', 403)
  }

  if (isAccountLocked(profile)) {
    const minsLeft = Math.ceil((new Date(profile.lockedUntil!).getTime() - Date.now()) / 60000)
    return fail(
      `Akaun dikunci selepas percubaan log masuk gagal berulang. Cuba lagi dalam ${minsLeft} minit.`,
      429
    )
  }

  const valid = await verifyPassword(password, profile.password)
  if (!valid) {
    await handleFailedLogin(email)
    await writeAuditLog({
      actorId: profile.id,
      action: 'LOGIN_FAILED',
      targetTable: 'profiles',
      targetId: profile.id,
      metadata: { email },
      ipAddress: ip,
    })
    return fail('E-mel atau kata laluan tidak sah.', 401)
  }

  await resetFailedLogin(profile.id)
  await writeAuditLog({
    actorId: profile.id,
    action: 'LOGIN_SUCCESS',
    targetTable: 'profiles',
    targetId: profile.id,
    ipAddress: ip,
  })

  const sessionUser = {
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    role: profile.role as 'user' | 'supervisor' | 'administrator',
    bahagian: profile.bahagian,
    phoneNo: profile.phoneNo,
  }
  const token = createToken(sessionUser)
  await setSessionCookie(token)

  return ok({ user: sessionUser })
})
