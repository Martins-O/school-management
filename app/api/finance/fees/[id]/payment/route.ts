import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import { paymentSchema } from '@/lib/validation/fee';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const rateLimited = rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return apiBadRequest('Invalid JSON body');
    }

    const parsed = paymentSchema.safeParse(body);
    if (!parsed.success) return apiBadRequest(parsed.error.issues[0].message);

    const { amount, paidAt } = parsed.data;

    await connectDB();

    const fee = await Fee.findOne({ _id: id, schoolId }).lean();
    if (!fee) return apiNotFound('Fee not found');

    if (fee.status === 'PAID') {
      return apiBadRequest('This fee is already fully paid');
    }

    const totalPaid = fee.payments.reduce((sum, p) => sum + p.amount, 0);
    const remaining = fee.amount - totalPaid;

    if (amount > remaining) {
      return apiBadRequest(
        `Payment of ${amount} exceeds outstanding balance of ${remaining}`
      );
    }

    const newTotalPaid = totalPaid + amount;
    let newStatus: 'UNPAID' | 'PARTIAL' | 'PAID';
    if (newTotalPaid >= fee.amount) {
      newStatus = 'PAID';
    } else if (newTotalPaid > 0) {
      newStatus = 'PARTIAL';
    } else {
      newStatus = 'UNPAID';
    }

    const updated = await Fee.findOneAndUpdate(
      { _id: id, schoolId },
      {
        $push: {
          payments: {
            amount,
            paidAt: new Date(paidAt),
            recordedBy: session.user.id,
          },
        },
        $set: { status: newStatus },
      },
      { new: true }
    )
      .populate('studentId', 'firstName lastName')
      .populate('feeStructureId', 'name')
      .lean();

    return apiSuccess({ fee: updated });
  } catch (error) {
    logger.error('finance/fees', 'POST /api/finance/fees/[id]/payment failed', error);
    return apiServerError();
  }
}
