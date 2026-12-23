import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { logger } from '@/lib/logger';
import { createTransporter, getSystemMailOptions } from '@/lib/email/transporter';
import {
  apiSuccess,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiServerError,
} from '@/lib/api/response';
import { rateLimit } from '@/lib/api/rateLimit';

export async function POST(request: NextRequest) {
  try {
    const rateLimited = await rateLimit(request);
    if (rateLimited) return rateLimited;

    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();
    if (session.user.role !== 'ADMIN') return apiForbidden('Only admins can test email');
    if (!session.user.email) return apiBadRequest('Your account has no email address');

    const transporter = createTransporter();
    if (!transporter) return apiBadRequest('SMTP not configured. Set SMTP_HOST env var.');

    const defaults = getSystemMailOptions();

    try {
      await transporter.sendMail({
        ...defaults,
        to: session.user.email,
        subject: 'Test Email — System SMTP Configuration',
        html: `
          <div style="font-family: sans-serif; padding: 24px;">
            <h2>SMTP Configuration Test</h2>
            <p>This is a test email from the system SMTP configuration.</p>
            <p>If you received this, your email settings are working correctly.</p>
          </div>
        `,
        text: 'SMTP Configuration Test\n\nIf you received this, your email settings are working correctly.',
      });

      return apiSuccess({ message: 'Test email sent successfully' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown SMTP error';
      logger.error('school', 'Test email failed', err);
      return apiBadRequest(`SMTP connection failed: ${message}`);
    }
  } catch (error) {
    logger.error('school', 'POST /api/school/test-email failed', error);
    return apiServerError();
  }
}
