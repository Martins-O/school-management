import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import Student from '@/lib/models/Student';
import User from '@/lib/models/User';
import { apiSuccess, apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rateLimit';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'SUPER_ADMIN') return apiForbidden();

    await connectDB();

    const { searchParams } = request.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;

    const schools = await School.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await School.countDocuments({});

    const schoolsWithStats = await Promise.all(
      schools.map(async (school) => {
        const sid = school._id.toString();
        const [studentCount, staffCount] = await Promise.all([
          Student.countDocuments({ schoolId: sid }),
          User.countDocuments({ schoolId: sid }),
        ]);
        return {
          _id: sid,
          name: school.name,
          slug: school.slug,
          type: school.type,
          currency: school.currency,
          contactEmail: school.contactEmail,
          isActive: school.isActive,
          createdAt: school.createdAt,
          studentCount,
          staffCount,
        };
      })
    );

    return apiSuccess({
      schools: schoolsWithStats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error('admin/schools', 'GET /api/admin/schools failed', error);
    return apiServerError();
  }
}
