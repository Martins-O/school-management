import { NextRequest } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/authOptions'
import { logger } from '@/lib/logger'
import connectDB from '@/lib/db/connect'
import Feedback from '@/lib/models/Feedback'
import School from '@/lib/models/School'
import { createFeedbackSchema, feedbackQuerySchema } from '@/lib/validation/feedback'
import {
  apiSuccess,
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response'
import { getSchoolId } from '@/lib/api/tenant'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return apiUnauthorized('Authentication required')

    const isSuperAdmin = session.user.role === 'SUPER_ADMIN'
    const schoolId = getSchoolId(request, session.user.schoolId)

    if (!isSuperAdmin && !schoolId) return apiForbidden('Tenant mismatch')

    const { searchParams } = request.nextUrl
    const parsed = feedbackQuerySchema.safeParse({
      category: searchParams.get('category') || undefined,
      status: searchParams.get('status') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    })
    if (!parsed.success) return apiBadRequest('Invalid query parameters')

    const { category, status, page, limit } = parsed.data

    await connectDB()

    const filter: Record<string, unknown> = {}

    if (!isSuperAdmin) {
      filter.schoolId = schoolId
    }

    if (category) filter.category = category
    if (status) filter.status = status

    // tenant-scope-ignore: super admins read all feedback; other roles filter.schoolId is set above
    const total = await Feedback.countDocuments(filter)
    const totalPages = Math.ceil(total / limit)

    // tenant-scope-ignore: super admins read all feedback; other roles filter.schoolId is set above
    const feedbacks = await Feedback.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()

    let schoolMap: Record<string, { name: string; contactEmail: string }> = {}

    if (isSuperAdmin) {
      const schoolIds = Array.from(new Set(feedbacks.map((f) => f.schoolId.toString())))
      const schools = await School.find({ _id: { $in: schoolIds } })
        .select('name contactEmail')
        .lean()

      schoolMap = Object.fromEntries(
        schools.map((s) => [s._id.toString(), { name: s.name, contactEmail: s.contactEmail }])
      )
    }

    const data = feedbacks.map((f) => {
      const raw = f as unknown as Record<string, unknown>
      return {
        ...f,
        _id: (raw._id as Record<string, string>).toString(),
        schoolId: (raw.schoolId as Record<string, string>).toString(),
        userId: (raw.userId as Record<string, string>).toString(),
        createdAt: raw.createdAt instanceof Date ? raw.createdAt.toISOString() : String(raw.createdAt),
        updatedAt: raw.updatedAt instanceof Date ? raw.updatedAt.toISOString() : String(raw.updatedAt),
        resolvedAt: raw.resolvedAt instanceof Date ? raw.resolvedAt.toISOString() : undefined,
        school: isSuperAdmin
          ? schoolMap[(raw.schoolId as Record<string, string>).toString()] ?? null
          : undefined,
      }
    })

    return apiSuccess({
      feedbacks: data,
      pagination: { page, limit, total, totalPages },
    })
  } catch (error) {
    logger.error('feedback', 'GET /api/feedback failed', error)
    return apiServerError()
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) return apiUnauthorized('Authentication required')

    if (session.user.role === 'SUPER_ADMIN') {
      return apiForbidden('Super admins cannot submit feedback')
    }

    const schoolId = getSchoolId(request, session.user.schoolId)
    if (!schoolId) return apiForbidden('Tenant mismatch')

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return apiBadRequest('Invalid JSON body')
    }

    const parsed = createFeedbackSchema.safeParse(body)
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]
      return apiBadRequest(firstError.message)
    }

    await connectDB()

    const feedback = await Feedback.create({
      schoolId: schoolId as string,
      userId: session.user.id,
      userName: `${session.user.firstName} ${session.user.lastName}`,
      userEmail: session.user.email,
      userRole: session.user.role,
      category: parsed.data.category,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: 'NEW',
    } as Record<string, unknown>)

    return apiCreated({
      _id: (feedback._id as unknown as string).toString(),
    })
  } catch (error) {
    logger.error('feedback', 'POST /api/feedback failed', error)
    return apiServerError()
  }
}
