import { db } from '@/lib/db'
import {
  hashPassword,
  validatePasswordComplexity,
  isValidEmail,
  createToken,
  setSessionCookie,
  writeAuditLog,
  getClientIP,
} from '@/lib/auth'
import { ok, fail, withErrorHandler, parseBody } from '@/lib/api'
import { z } from 'zod'

const registerSchema = z.object({
  fullName: z.string().min(3, 'Nama penuh mestilah sekurang-kurangnya 3 aksara.'),
  email: z.string().email('E-mel tidak sah.'),
  password: z.string(),
  phoneNo: z.string().optional(),
  bahagian: z.string().optional(),
})

export const POST = withErrorHandler(async (request: Request) => {
  const body = await parseBody(request)
  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) {
    return fail('Input tidak sah.', 422, parsed.error.issues)
  }
  const { fullName, email, password, phoneNo, bahagian } = parsed.data
  const ip = getClientIP(request)

  if (!isValidEmail(email)) {
    return fail('Format e-mel tidak sah.', 422)
  }

  const passwordCheck = validatePasswordComplexity(password)
  if (!passwordCheck.valid) {
    return fail(passwordCheck.message!, 422)
  }

  const existing = await db.profile.findUnique({ where: { email: email.toLowerCase() } })
  if (existing) {
    return fail('E-mel ini telah berdaftar. Sila log masuk.', 409)
  }

  const hashed = await hashPassword(password)
  const profile = await db.profile.create({
    data: {
      email: email.toLowerCase(),
      password: hashed,
      fullName,
      phoneNo: phoneNo || null,
      bahagian: bahagian || null,
      role: 'user', // self-registration always 'user'
    },
  })

  await writeAuditLog({
    actorId: profile.id,
    action: 'REGISTER',
    targetTable: 'profiles',
    targetId: profile.id,
    metadata: { email, fullName },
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

  return ok({ user: sessionUser }, 201)
})
