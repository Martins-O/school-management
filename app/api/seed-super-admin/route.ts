import { NextRequest } from 'next/server'
import crypto from 'crypto'
import connectDB from '@/lib/db/connect'
import SystemAdmin from '@/lib/models/SystemAdmin'
import bcrypt from 'bcryptjs'
import { logger } from '@/lib/logger'

const SALT_ROUNDS = 12
const MIN_PASSWORD_LENGTH = 16

/**
 * One-shot bootstrap of the platform super-admin.
 *
 * This route previously fell back to a hardcoded default password
 * (`Super@123`) and silently reset the password of an existing super-admin on
 * every call. Combined with a leaked SEED_TOKEN that made it a permanent,
 * unauthenticated-looking privilege-escalation primitive: `SUPER_ADMIN` bypasses
 * `schoolId` scoping everywhere.
 *
 * It now:
 *   - fails closed if SUPER_ADMIN_PASSWORD is unset or too weak,
 *   - refuses to run in production (use the `scripts/seed-super-admin.ts` CLI),
 *   - refuses to overwrite an existing super-admin.
 */
export async function POST(request: NextRequest) {
  const auth = request.headers.get('authorization')
  const seedToken = process.env.SEED_TOKEN

  // Fail closed when SEED_TOKEN is unset — a missing env var must never mean
  // "allow everyone".
  if (!seedToken || auth !== `Bearer ${seedToken}`) {
    return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  if (process.env.NODE_ENV === 'production') {
    logger.error('seed-super-admin', 'blocked bootstrap route in production')
    return Response.json(
      { success: false, error: 'This route is disabled in production. Use scripts/seed-super-admin.ts.' },
      { status: 403 }
    )
  }

  const email = process.env.SUPER_ADMIN_EMAIL
  const password = process.env.SUPER_ADMIN_PASSWORD
  const name = process.env.SUPER_ADMIN_NAME ?? 'System Administrator'

  if (!email || !password) {
    logger.error('seed-super-admin', 'SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD are not configured')
    return Response.json(
      { success: false, error: 'SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set explicitly' },
      { status: 500 }
    )
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return Response.json(
      { success: false, error: `SUPER_ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters` },
      { status: 400 }
    )
  }

  try {
    await connectDB()

    // Constant-time comparison of the seed token.
    const expected = Buffer.from(`Bearer ${seedToken}`)
    const provided = Buffer.from(auth ?? '')
    const authorised =
      expected.length === provided.length && crypto.timingSafeEqual(expected, provided)
    if (!authorised) {
      return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const existing = await SystemAdmin.findOne({ email })
    if (existing) {
      return Response.json(
        { success: false, error: 'A super-admin with that email already exists. Refusing to overwrite.' },
        { status: 409 }
      )
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
    await SystemAdmin.create({ email, passwordHash, name, isActive: true })

    return Response.json({ success: true, data: { message: 'Super admin created', email } })
  } catch (error) {
    logger.error('seed-super-admin', 'POST /api/seed-super-admin failed', error)
    return Response.json({ success: false, error: 'Failed to create super admin' }, { status: 500 })
  }
}