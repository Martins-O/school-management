import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import FeeStructure from '@/lib/models/FeeStructure';
import Student from '@/lib/models/Student';
import Fee from '@/lib/models/Fee';
import mongoose from 'mongoose';
import { generateFeesSchema } from '@/lib/validation/fee';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';
import { withIdempotency } from '@/lib/middleware/withIdempotency';

export async function POST(request: NextRequest) {
  return withIdempotency(request, async () => {
    try {
      const rateLimited = rateLimit(request);
      if (rateLimited) return rateLimited;
      const session = await getServerSession(authOptions);
      if (!session) return apiUnauthorized();
      if (session.user.role !== 'ADMIN') return apiForbidden();

      const schoolId = getSchoolId(request, session.user.schoolId);
      if (!schoolId) return apiForbidden('Tenant mismatch');

      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return apiBadRequest('Invalid JSON body');
      }

      const parsed = generateFeesSchema.safeParse(body);
      if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

      const { classId, term, academicYear, feeStructureIds, dueDate } = parsed.data;

      await connectDB();

      const structureFilter: Record<string, unknown> = {
        schoolId,
        isActive: true,
        term,
        academicYear,
      };
      if (feeStructureIds && feeStructureIds.length > 0) {
        structureFilter._id = {
          $in: feeStructureIds.map((id: string) => new mongoose.Types.ObjectId(id)),
        };
      }

      const structures = await FeeStructure.find(structureFilter).lean();
      if (structures.length === 0) {
        return apiBadRequest('No active fee structures found for this term and academic year');
      }

      const studentFilter: Record<string, unknown> = {
        schoolId,
        status: 'ACTIVE',
      };

      if (classId) {
        studentFilter.classId = new mongoose.Types.ObjectId(classId);
      }

      const students = await Student.find(studentFilter).select('_id classId').lean();
      if (students.length === 0) {
        return apiBadRequest('No active students found');
      }

      let created = 0;
      let skipped = 0;

      for (const structure of structures) {
        const applicableStudents = structure.applicableTo === 'ALL'
          ? students
          : students.filter((s) =>
              structure.classId
                ? (s as unknown as Record<string, unknown>).classId?.toString() === structure.classId.toString()
                : false
            );

        for (const student of applicableStudents) {
          const feeFilter: Record<string, unknown> = {
            schoolId,
            feeStructureId: structure._id,
            studentId: student._id,
            term,
            academicYear,
          };
          const existing = await Fee.findOne(feeFilter)
            .select('_id')
            .lean();

          if (existing) {
            skipped++;
            continue;
          }

          await Fee.create({
            schoolId,
            classId: (student as unknown as Record<string, unknown>).classId,
            studentId: student._id,
            feeStructureId: structure._id,
            description: structure.name,
            amount: structure.amount,
            currency: structure.currency,
            dueDate: dueDate ? new Date(dueDate) : new Date(),
            status: 'UNPAID',
            payments: [],
            term,
            academicYear,
          } as Record<string, unknown>);

          created++;
        }
      }

      return apiSuccess({ created, skipped, totalStructures: structures.length, totalStudents: students.length });
    } catch (error) {
      logger.error('finance/fees', 'POST /api/finance/fees/generate failed', error);
      return apiServerError();
    }
  });
}
