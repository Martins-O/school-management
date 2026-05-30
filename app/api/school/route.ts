import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import connectDB from '@/lib/db/connect';
import School from '@/lib/models/School';
import {
  apiSuccess,
  apiUnauthorized,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const schoolId = session.user.schoolId;

    await connectDB();

    const school = await School.findById(schoolId)
      .select('name type currency academicYearConfig gradingConfig slug')
      .lean();

    if (!school) return apiNotFound('School not found');

    return apiSuccess({ school });
  } catch (error) {
    console.error('GET /api/school error:', error);
    return apiServerError();
  }
}
