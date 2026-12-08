import { NextResponse } from 'next/server'
import { hasBearer } from '../../../../lib/auth'
import { releaseHold } from '../../../../lib/holds'

export const runtime = 'nodejs'

// Scripted access to the human-gated release (Boundary 2). The /admin area
// uses the same function. Bearer ADMIN_API_SECRET required.
export async function POST(req: Request): Promise<Response> {
  if (!hasBearer(req, 'ADMIN_API_SECRET')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  let body: { reservationId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const { reservationId } = body
  if (!reservationId || typeof reservationId !== 'string' || !/^[0-9a-f-]{36}$/i.test(reservationId)) {
    return NextResponse.json({ error: 'reservationId (uuid) is required' }, { status: 400 })
  }
  const result = await releaseHold(reservationId)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status })
  return NextResponse.json({ released: true, reservationId, warnings: result.warnings })
}
