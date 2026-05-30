import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth/authOptions';
import { apiUnauthorized } from '@/lib/api/response';

export async function withAuth(): Promise<NextResponse | null> {
  const session = await getServerSession(authOptions);

  if (!session) {
    return apiUnauthorized('Authentication required');
  }

  return null;
}
