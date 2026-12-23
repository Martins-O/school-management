import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import connectDB from '@/lib/db/connect';
import Fee from '@/lib/models/Fee';
import Student from '@/lib/models/Student';
import School from '@/lib/models/School';
import { buildPaymentReceiptHtml, buildFinalReceiptHtml } from '@/lib/finance/receiptTemplate';
import { proxyToRender } from '@/lib/reportCard/proxyToRender';
import {
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiServerError,
} from '@/lib/api/response';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden();

    const schoolId = getSchoolId(request, session.user.schoolId);
    if (!schoolId) return apiForbidden('Tenant mismatch');
    const { id } = await params;

    let body: { paymentIndex?: number } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    await connectDB();

    const fee = await Fee.findOne({ _id: id, schoolId }).lean();
    if (!fee) return apiNotFound('Fee not found');

    const [student, school] = await Promise.all([
      Student.findOne({ _id: fee.studentId, schoolId }).select('firstName lastName').lean(),
      School.findById(schoolId).select('name currency').lean(),
    ]);
    if (!student) return apiNotFound('Student not found');
    if (!school) return apiServerError('School not found');

    const schoolName = (school as unknown as { name: string }).name;
    const currency = fee.currency;
    const studentName = `${(student as unknown as { firstName: string }).firstName} ${(student as unknown as { lastName: string }).lastName}`;

    const payments = (fee.payments ?? []) as Array<{ amount: number; paidAt: Date }>;

    if (body.paymentIndex !== undefined) {
      const idx = Number(body.paymentIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= payments.length) {
        return apiBadRequest('Invalid payment index');
      }
      const upTo = payments.slice(0, idx + 1).reduce((s, p) => s + p.amount, 0);
      const balance = fee.amount - upTo;
      const receiptNumber = `${fee._id.toString().slice(-6)}-${idx + 1}`;
      const html = buildPaymentReceiptHtml({
        schoolName,
        studentName,
        description: fee.description,
        currency,
        amountPaid: payments[idx].amount,
        totalAmount: fee.amount,
        balance,
        paidAt: new Date(payments[idx].paidAt).toLocaleDateString(),
        receiptNumber,
      });
      const pdf = await proxyToRender(html);
      return new Response(new Uint8Array(pdf), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="receipt-${fee._id}-${idx + 1}.pdf"`,
          'Content-Length': pdf.length.toString(),
        },
      });
    }

    const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
    const balance = fee.amount - totalPaid;
    const receiptNumber = `${fee._id.toString().slice(-6)}-final`;
    const html = buildFinalReceiptHtml({
      schoolName,
      studentName,
      description: fee.description,
      currency,
      totalAmount: fee.amount,
      totalPaid,
      balance,
      payments: payments.map((p) => ({ amount: p.amount, paidAt: new Date(p.paidAt).toLocaleDateString() })),
      receiptNumber,
    });
    const pdf = await proxyToRender(html);
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="final-receipt-${fee._id}.pdf"`,
        'Content-Length': pdf.length.toString(),
      },
    });
  } catch (error) {
    logger.error('finance/receipt', 'POST receipt failed', error);
    return apiServerError();
  }
}
