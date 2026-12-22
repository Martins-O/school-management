import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/authOptions'
import { logger } from '@/lib/logger'
import connectDB from '@/lib/db/connect'
import Feedback from '@/lib/models/Feedback'
import School from '@/lib/models/School'
import { updateFeedbackSchema } from '@/lib/validation/feedback'
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response'
import { getSchoolId } from '@/lib/api/tenant'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return apiUnauthorized('Authentication required')

    const isSuperAdmin = session.user.role === 'SUPER_ADMIN'
    const schoolId = getSchoolId(request, session.user.schoolId)

    if (!isSuperAdmin && !schoolId) return apiForbidden('Tenant mismatch')

    const { id } = await params

    await connectDB()

    const filter: Record<string, unknown> = { _id: id }
    if (!isSuperAdmin) {
      filter.schoolId = schoolId
    }

    // tenant-scope-ignore: super admins read any feedback; other roles have filter.schoolId set above
    const feedback = await Feedback.findOne(filter).lean()
    if (!feedback) return apiNotFound('Feedback not found')

    let schoolInfo: { name: string; contactEmail: string } | null = null
    if (isSuperAdmin) {
      const school = await School.findById(feedback.schoolId)
        .select('name contactEmail')
        .lean()
      if (school) {
        schoolInfo = { name: school.name, contactEmail: school.contactEmail }
      }
    }

    const raw = feedback as unknown as Record<string, unknown>
    return apiSuccess({
      ...feedback,
      _id: (raw._id as Record<string, string>).toString(),
      schoolId: (raw.schoolId as Record<string, string>).toString(),
      userId: (raw.userId as Record<string, string>).toString(),
      createdAt: raw.createdAt instanceof Date ? raw.createdAt.toISOString() : String(raw.createdAt),
      updatedAt: raw.updatedAt instanceof Date ? raw.updatedAt.toISOString() : String(raw.updatedAt),
      resolvedAt: raw.resolvedAt instanceof Date ? raw.resolvedAt.toISOString() : undefined,
      school: schoolInfo,
    })
  } catch (error) {
    logger.error('feedback', 'GET /api/feedback/[id] failed', error)
    return apiServerError()
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return apiUnauthorized('Authentication required')

    if (session.user.role !== 'SUPER_ADMIN') {
      return apiForbidden('Only super admins can update feedback')
    }

    const { id } = await params

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return apiBadRequest('Invalid JSON body')
    }

    const parsed = updateFeedbackSchema.safeParse(body)
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]
      return apiBadRequest(firstError.message)
    }

    await connectDB()

    // tenant-scope-ignore: only super admins reach this branch and manage feedback across schools
    const feedback = await Feedback.findById(id)
    if (!feedback) return apiNotFound('Feedback not found')

    const fb = feedback as unknown as Record<string, unknown>
    if (parsed.data.status) {
      fb.status = parsed.data.status
      if (parsed.data.status === 'RESOLVED') {
        fb.resolvedAt = new Date()
        fb.resolvedBy = session.user.email
      }
    }

    if (parsed.data.adminNote !== undefined) {
      fb.adminNote = parsed.data.adminNote
    }

    await feedback.save()

    return apiSuccess({ _id: (fb._id as Record<string, string>).toString() })
  } catch (error) {
    logger.error('feedback', 'PATCH /api/feedback/[id] failed', error)
    return apiServerError()
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return apiUnauthorized('Authentication required')

    if (session.user.role !== 'SUPER_ADMIN') {
      return apiForbidden('Only super admins can delete feedback')
    }

    const { id } = await params

    await connectDB()

    // tenant-scope-ignore: only super admins reach this branch and manage feedback across schools
    const feedback = await Feedback.findByIdAndDelete(id)
    if (!feedback) return apiNotFound('Feedback not found')

    return apiSuccess({ _id: id })
  } catch (error) {
    logger.error('feedback', 'DELETE /api/feedback/[id] failed', error)
    return apiServerError()
  }
}
