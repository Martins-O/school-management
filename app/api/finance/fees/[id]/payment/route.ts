import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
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
  return withIdempotency(request, async (session) => {
    try {
      const rateLimited = await rateLimit(request);
      if (rateLimited) return rateLimited;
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

      const paymentDoc = {
        amount,
        paidAt: new Date(paidAt),
        recordedBy: new mongoose.Types.ObjectId(session.user.id),
      };

      // Apply the payment only if the current total plus this payment still
      // fits inside the invoice amount. Doing the check in the filter makes
      // concurrent payments safe: the earlier read-then-write let two
      // requests both pass the balance check and overpay the invoice.
      const updated = await Fee.findOneAndUpdate(
        {
          _id: id,
          schoolId,
          status: { $ne: 'PAID' },
          $expr: {
            $lte: [
              { $add: [{ $sum: { $ifNull: ['$payments.amount', []] } }, amount] },
              '$amount',
            ],
          },
        },
        [
          {
            $set: {
              payments: {
                $concatArrays: [{ $ifNull: ['$payments', []] }, [paymentDoc]],
              },
            },
          },
          {
            $set: {
              status: {
                $cond: [
                  { $gte: [{ $sum: '$payments.amount' }, '$amount'] },
                  'PAID',
                  'PARTIAL',
                ],
              },
            },
          },
        ],
        { returnDocument: 'after', updatePipeline: true }
      ).lean();

      if (!updated) {
        // Another request changed the invoice between our read and our write.
        const latest = await Fee.findOne({ _id: id, schoolId }).lean();
        if (!latest) return apiNotFound('Fee not found');
        if (latest.status === 'PAID') {
          return apiBadRequest('This fee is already fully paid');
        }
        const latestPaid = latest.payments.reduce((sum, p) => sum + p.amount, 0);
        return apiBadRequest(
          `Payment of ${amount} exceeds outstanding balance of ${latest.amount - latestPaid}`
        );
      }

      try {
        const updatedDoc = updated as unknown as Record<string, unknown>;
        const [school, student] = await Promise.all([
          School.findById(schoolId).select('name currency').lean(),
          Student.findOne({ _id: updatedDoc.studentId as string, schoolId })
            .select('firstName lastName guardians')
            .lean(),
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
