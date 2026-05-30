import { NextRequest } from 'next/server';
import mongoose from 'mongoose';

const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;

export function getTenantId(request: NextRequest): mongoose.Types.ObjectId {
  const schoolId = request.headers.get('x-school-id');

  if (!schoolId) {
    throw new Error('Missing tenant context');
  }

  if (!OBJECT_ID_REGEX.test(schoolId)) {
    throw new Error('Invalid tenant ID');
  }

  return new mongoose.Types.ObjectId(schoolId);
}
