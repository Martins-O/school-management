import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import User from '@/lib/models/User';
import School from '@/lib/models/School';
import ClassModel from '@/lib/models/Class';
import Subject from '@/lib/models/Subject';
import { buildLoginUrl } from '@/lib/email/notificationHelpers';
import { buildWelcomeTeacherHtml } from '@/lib/email/templates/welcomeTeacher';
import { notify } from '@/lib/notification';
import { createStaffSchema, staffQuerySchema } from '@/lib/validation/staff';
import {
  apiSuccess,
  apiCreated,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { staffFilter } from '@/lib/api/filters';
import { rateLimit } from '@/lib/api/rateLimit';
import { withIdempotency } from '@/lib/middleware/withIdempotency';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized('Authentication required');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    const { searchParams } = request.nextUrl;
    const parsed = staffQuerySchema.safeParse({
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      search: searchParams.get('search') || undefined,
      role: searchParams.get('role') || undefined,
      isActive: searchParams.get('isActive') || undefined,
    });

    if (!parsed.success) {
      return apiBadRequest('Invalid query parameters');
    }

    const { page, limit, search, role, isActive } = parsed.data;

    await connectDB();

    const filter = staffFilter(schoolId, {
      role,
      isActive,
      search,
      selfOnly: session.user.role === 'TEACHER' ? session.user.id : undefined,
    });

    const skip = (page - 1) * limit;

    const [users, total, activeCount, teacherCount, adminCount] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
      User.countDocuments({ schoolId, isActive: true }),
      User.countDocuments({ schoolId, role: 'TEACHER' }),
      User.countDocuments({ schoolId, role: 'ADMIN' }),
    ]);

    return apiSuccess({
      staff: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      counts: {
        active: activeCount,
        teachers: teacherCount,
        admins: adminCount,
      },
    });
  } catch (error) {
    logger.error('staff', 'GET /api/staff failed', error);
    return apiServerError();
  }
}

export async function POST(request: NextRequest) {
  return withIdempotency(request, async (session) => {
    try {
      const rateLimited = await rateLimit(request);
      if (rateLimited) return rateLimited;
      if (!session) return apiUnauthorized('Authentication required');
      if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can create staff');

      const schoolId = getSchoolId(request, session.user.schoolId);
      if (!schoolId) return apiForbidden('Tenant mismatch');

      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return apiBadRequest('Invalid JSON body');
      }

      const parsed = createStaffSchema.safeParse(body);
      if (!parsed.success) {
        const firstError = parsed.error.issues[0];
        return apiBadRequest(firstError.message);
      }

      const { firstName, lastName, email, role, assignedClassIds, assignedSubjectIds } =
        parsed.data;

      await connectDB();

      const existing = await User.findOne({ schoolId, email }).select('_id').lean();
      if (existing) {
        return apiBadRequest('A user with this email already exists in your school');
      }

      // Referenced classes and subjects must belong to THIS school. The Zod
      // schema only proves the ids are well-formed ObjectIds, so without this an
      // admin could persist another tenant's class ids and /api/profile would
      // populate and return that tenant's class names (DATA-03).
      const requestedClassIds = assignedClassIds ?? [];
      const requestedSubjectIds = assignedSubjectIds ?? [];

      if (requestedClassIds.length > 0) {
        const found = await ClassModel.countDocuments({
          _id: { $in: requestedClassIds },
          schoolId,
        });
        if (found !== requestedClassIds.length) {
          return apiBadRequest('One or more assigned classes do not belong to your school');
        }
      }

      if (requestedSubjectIds.length > 0) {
        const found = await Subject.countDocuments({
          _id: { $in: requestedSubjectIds },
          schoolId,
        });
        if (found !== requestedSubjectIds.length) {
          return apiBadRequest('One or more assigned subjects do not belong to your school');
        }
      }

      const tempPassword = crypto.randomUUID().slice(0, 12);

      const user = await User.create({
        schoolId,
        firstName,
        lastName,
        email,
        passwordHash: tempPassword,
        role,
        assignedClassIds: assignedClassIds ?? [],
        assignedSubjectIds: assignedSubjectIds ?? [],
        isActive: true,
      });

      try {
        const school = await School.findById(schoolId).select('name slug').lean();
        if (school) {
          const schoolName = (school as unknown as Record<string, unknown>).name as string;
          const slug = (school as unknown as Record<string, unknown>).slug as string;
          const loginUrl = buildLoginUrl(slug);

          await notify({
            schoolId,
            type: 'STAFF_CREATED',
            title: 'Staff Added',
            message: `${firstName} ${lastName} (${role}) has been added to the staff. A welcome email has been sent.`,
            data: { staffId: user._id.toString(), role },
            recipients: [
              { userId: session.user.id, preferences: { inApp: true, email: false, sms: false } },
              { userId: user._id.toString(), email, preferences: { inApp: false, email: true, sms: false } },
            ],
            email: {
              subject: `Welcome to ${schoolName} — Your Account Details`,
              html: buildWelcomeTeacherHtml({
                schoolName,
                teacherName: `${firstName} ${lastName}`,
                email,
                temporaryPassword: tempPassword,
                loginUrl,
              }),
            },
          });
        }
      } catch (e) {
        logger.warn('staff', 'Failed to send notifications for new staff', e);
      }

      return apiCreated({
        staff: {
          _id: user._id.toString(),
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          assignedClassIds: user.assignedClassIds,
          assignedSubjectIds: user.assignedSubjectIds,
          isActive: user.isActive,
          createdAt: user.createdAt,
        },
        temporaryPassword: tempPassword,
      });
    } catch (error) {
      logger.error('staff', 'POST /api/staff failed', error);
      return apiServerError();
    }
  });
}
