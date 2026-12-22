import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { getSchoolId } from '../tenant';

function requestWithSchoolHeader(schoolId: string): NextRequest {
  return new NextRequest('http://localhost/api/students', {
    headers: { 'x-school-id': schoolId },
  });
}

describe('getSchoolId tenant resolution', () => {
  it('uses the session schoolId and ignores a client-supplied x-school-id header', () => {
    const sessionSchoolId = '507f1f77bcf86cd799439011';
    const otherSchoolId = '507f1f77bcf86cd799439022';

    expect(getSchoolId(requestWithSchoolHeader(otherSchoolId), sessionSchoolId)).toBe(sessionSchoolId);
  });

  it('returns null when the session has no schoolId, even if the header is present', () => {
    const otherSchoolId = '507f1f77bcf86cd799439022';

    expect(getSchoolId(requestWithSchoolHeader(otherSchoolId), undefined)).toBeNull();
  });
});
