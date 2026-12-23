import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import mongoose from 'mongoose';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Student from '@/lib/models/Student';
import Class from '@/lib/models/Class';
import { apiSuccess, apiBadRequest, apiUnauthorized, apiForbidden, apiServerError } from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';
import { z } from 'zod';

const schema = z.object({
  fromClassId: z.string().regex(/^[a-f0-9]{24}$/i),
  toClassId: z.string().regex(/^[a-f0-9]{24}$/i),
});

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can promote students');

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');

    let body: unknown;
    try { body = await request.json(); } catch { return apiBadRequest('Invalid JSON body'); }

    const parsed = schema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    const { fromClassId, toClassId } = parsed.data;
    if (fromClassId === toClassId) return apiBadRequest('Source and target classes must differ');

    await connectDB();

    const [fromClass, toClass] = await Promise.all([
      Class.findOne({ _id: fromClassId, schoolId }).lean(),
      Class.findOne({ _id: toClassId, schoolId }).lean(),
    ]);
    if (!fromClass) return apiBadRequest('Source class not found');
    if (!toClass) return apiBadRequest('Target class not found');

    const students = await Student.find({ schoolId, classId: fromClassId, status: 'ACTIVE' }).select('_id').lean();
    const ids = students.map((s) => s._id);

    if (ids.length === 0) return apiSuccess({ promoted: 0 });

    const dbSession = await mongoose.startSession();
    try {
      await dbSession.withTransaction(async () => {
        await Student.updateMany(
          { _id: { $in: ids }, schoolId },
          { $set: { classId: toClassId } },
          { session: dbSession }
        );
        await Class.updateOne(
          { _id: fromClassId, schoolId },
          { $pull: { studentIds: { $in: ids } } },
          { session: dbSession }
        );
        await Class.updateOne(
          { _id: toClassId, schoolId },
          { $addToSet: { studentIds: { $each: ids } } },
          { session: dbSession }
        );
      });
    } finally {
      await dbSession.endSession();
    }

    return apiSuccess({ promoted: ids.length });
  } catch (error) {
    logger.error('students/promote', 'POST failed', error);
    return apiServerError();
  }
}
