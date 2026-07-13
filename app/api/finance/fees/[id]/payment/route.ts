import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import School from '@/lib/models/School';
import Student from '@/lib/models/Student';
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
import { withIdempotency } from '@/lib/middleware/withIdempotency';
import { notify } from '@/lib/notification';
import { queueEmail } from '@/lib/email/sendEmail';
import { buildPaymentReceiptHtml } from '@/lib/email/templates/paymentReceipt';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withIdempotency(request, async () => {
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
      ).lean();

      try {
        const updatedDoc = updated as unknown as Record<string, unknown>;
        const [school, student] = await Promise.all([
          School.findById(schoolId).select('name currency').lean(),
          Student.findById(updatedDoc.studentId).select('firstName lastName guardians').lean(),
        ]);

        if (school && student) {
          const schoolName = (school as unknown as Record<string, unknown>).name as string;
          const studentData = student as unknown as Record<string, unknown>;
          const studentName = `${studentData.firstName} ${studentData.lastName}`;
          const currency = updatedDoc.currency as string;
          const payments = updatedDoc.payments as Array<Record<string, unknown>>;
          const totalPaid = payments.reduce((s: number, p: Record<string, unknown>) => s + (p.amount as number), 0);
          const balance = (updatedDoc.amount as number) - totalPaid;

          await notify({
            schoolId,
            type: 'PAYMENT_RECEIVED',
            title: 'Payment Received',
            message: `Payment of ${currency}${amount} received for ${studentName} (${updatedDoc.description as string}).`,
            data: { feeId: id, amount, status: updatedDoc.status as string },
            recipients: [
              { userId: session.user.id, preferences: { inApp: true, email: false, sms: false } },
            ],
          });

          const guardians = studentData.guardians as Array<Record<string, unknown>> | undefined;
          const guardian = guardians?.find((g: Record<string, unknown>) => g.email);
          if (guardian) {
            const systemAddress = process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com';
            await queueEmail({
              schoolId,
              to: [guardian.email as string],
              from: `"${schoolName}" <${systemAddress}>`,
              subject: `Payment Receipt — ${studentName}`,
              html: buildPaymentReceiptHtml({
                schoolName,
                studentName,
                description: updatedDoc.description as string,
                amountPaid: amount,
                totalAmount: updatedDoc.amount as number,
                balance,
                currency,
                paidAt: new Date(paidAt).toLocaleDateString(),
              }),
            });
          }
        }
      } catch (e) {
        logger.warn('finance/fees', 'Failed to send payment notification', e);
      }

      return apiSuccess({ fee: updated });
    } catch (error) {
      logger.error('finance/fees', 'POST /api/finance/fees/[id]/payment failed', error);
      return apiServerError();
    }
  });
}
