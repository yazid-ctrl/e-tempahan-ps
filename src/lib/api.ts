import { NextResponse } from 'next/server'
import { AuthError } from './auth'
import { ZodError } from 'zod'

// ============================================================
// Standardised API response helpers
// ============================================================

export function ok<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

export function created<T>(data: T) {
  return NextResponse.json({ success: true, data }, { status: 201 })
}

export function fail(message: string, status: number = 400, details?: unknown) {
  return NextResponse.json(
    { success: false, error: message, details },
    { status }
  )
}

// ============================================================
// Unified error handler wrapper for API routes
// ============================================================
export function withErrorHandler<TArgs extends unknown[]>(
  handler: (...args: TArgs) => Promise<NextResponse>
): (...args: TArgs) => Promise<NextResponse> {
  return async (...args: TArgs) => {
    try {
      return await handler(...args)
    } catch (err) {
      if (err instanceof AuthError) {
        return fail(err.message, err.statusCode)
      }
      if (err instanceof ZodError) {
        return fail('Pengesahan input gagal.', 422, err.issues)
      }
      console.error('[API Error]', err)
      const message = err instanceof Error ? err.message : 'Ralat pelayan dalaman.'
      return fail(message, 500)
    }
  }
}

// ============================================================
// Parse JSON body safely
// ============================================================
export async function parseBody<T = unknown>(request: Request): Promise<T> {
  const text = await request.text()
  if (!text) return {} as T
  return JSON.parse(text) as T
}
