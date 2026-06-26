import { NextRequest } from 'next/server';
import { processEmailQueue } from '@/lib/email/processQueue';
import { logger } from '@/lib/logger';
import { apiForbidden, apiServerError, apiSuccess } from '@/lib/api/response';

export async function POST(request: NextRequest) {
  const token = request.headers.get('x-internal-token');
  if (token !== process.env.INTERNAL_API_TOKEN) {
    return apiForbidden('Unauthorized');
  }

  try {
    const result = await processEmailQueue();
    return apiSuccess(result);
  } catch (error) {
    logger.error('cron', 'process-emails failed', error);
    return apiServerError();
  }
}
