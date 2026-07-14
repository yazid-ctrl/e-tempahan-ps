import { db } from '@/lib/db'
import { requireRole } from '@/lib/auth'
import { ok, fail, withErrorHandler } from '@/lib/api'

// GET /api/reports/audit — PRD §FR-7.2 (administrator only)
export const GET = withErrorHandler(async (request: Request) => {
  await requireRole('administrator')
  const { searchParams } = new URL(request.url)
  const action = searchParams.get('action')
  const limit = Math.min(parseInt(searchParams.get('limit') || '200', 10), 1000)

  const logs = await db.auditLog.findMany({
    where: action ? { action } : {},
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { actor: { select: { id: true, fullName: true, email: true, role: true } } },
  })

  return ok({
    logs: logs.map(l => ({
      ...l,
      metadata: l.metadata ? JSON.parse(l.metadata) : null,
    })),
  })
})
