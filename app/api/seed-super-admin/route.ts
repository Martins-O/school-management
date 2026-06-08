import { NextRequest } from 'next/server'
import connectDB from '@/lib/db/connect'
import SystemAdmin from '@/lib/models/SystemAdmin'
import bcrypt from 'bcryptjs'

const SALT_ROUNDS = 12

export async function POST(request: NextRequest) {
  const auth = request.headers.get('authorization')
  const seedToken = process.env.SEED_TOKEN

  if (!seedToken || auth !== `Bearer ${seedToken}`) {
    return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  await connectDB()

  const email = process.env.SUPER_ADMIN_EMAIL ?? 'superadmin@system.edu'
  const password = process.env.SUPER_ADMIN_PASSWORD ?? 'Super@123'
  const name = process.env.SUPER_ADMIN_NAME ?? 'System Administrator'

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

  const existing = await SystemAdmin.findOne({ email })
  if (existing) {
    existing.passwordHash = passwordHash
    existing.name = name
    existing.isActive = true
    await existing.save()
    return Response.json({ success: true, data: { message: 'Super admin updated', email } })
  }

  await SystemAdmin.create({ email, passwordHash, name, isActive: true })
  return Response.json({ success: true, data: { message: 'Super admin created', email } })
}
