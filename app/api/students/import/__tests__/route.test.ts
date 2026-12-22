import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  mockInsertMany: vi.fn(),
  mockClassFind: vi.fn(),
}));

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    nextUrl: URL;
    headers: Headers;
    constructor(url: string, init?: RequestInit) {
      this.nextUrl = new URL(url);
      this.headers = new Headers(init?.headers);
      this._init = init;
    }
    private _init?: RequestInit;
    json() { return this._init?.body ? JSON.parse(this._init.body as string) : {}; }
    formData() { return Promise.resolve(new Map()); }
  },
  NextResponse: {
    json: (data: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: () => Promise.resolve(data),
      headers: new Headers({ 'content-type': 'application/json' }),
    }),
  },
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/auth/authOptions', () => ({ authOptions: {} }));
vi.mock('@/lib/db/connect', () => ({ default: vi.fn() }));
vi.mock('@/lib/api/tenant', () => ({ getSchoolId: vi.fn() }));
vi.mock('@/lib/api/rateLimit', () => ({ rateLimit: vi.fn() }));
vi.mock('@/lib/models/Student', () => ({ default: { insertMany: mocks.mockInsertMany } }));
vi.mock('@/lib/models/Class', () => ({ default: { find: mocks.mockClassFind } }));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { getSchoolId } from '@/lib/api/tenant';
import { rateLimit } from '@/lib/api/rateLimit';
import { POST } from '../route';

const mockGetServerSession = vi.mocked(getServerSession);
const mockGetSchoolId = vi.mocked(getSchoolId);
const mockRateLimit = vi.mocked(rateLimit);

const adminSession = {
  user: { id: 'a1', schoolId: 's1', role: 'ADMIN', email: 'a@b.com' },
  expires: '2099-01-01',
};

function chainSelect(arr: unknown[]) {
  return { select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(arr) };
}

function csvBlob(text: string): Blob {
  return new Blob([text], { type: 'text/csv' });
}

function makeRequest(formDataMap: Map<string, unknown>) {
  const req = new NextRequest('http://s1.localhost:3000/api/students/import', { method: 'POST' });
  req.formData = vi.fn().mockResolvedValue({
    get: (key: string) => formDataMap.get(key) ?? null,
  });
  return req;
}

const headerLine = 'firstname,lastname,dateofbirth,gender,level,classid';
const validRow = 'John,Doe,2010-05-15,MALE,PRIMARY,class1';

describe('POST /api/students/import', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRateLimit.mockResolvedValue(null);
    mockGetServerSession.mockResolvedValue(adminSession);
    mockGetSchoolId.mockReturnValue('s1');
  });

  it('returns 403 for non-admin users', async () => {
    mockGetServerSession.mockResolvedValueOnce({
      user: { id: 't1', schoolId: 's1', role: 'TEACHER', email: 't@b.com' },
      expires: '2099-01-01',
    });

    const res = await POST(makeRequest(new Map([['file', csvBlob('a,b')]])));
    expect(res.status).toBe(403);
  });

  it('returns 429 when rate limited', async () => {
    mockRateLimit.mockResolvedValueOnce({ status: 429, json: () => Promise.resolve({ error: 'Too many' }) } as never);

    const res = await POST(makeRequest(new Map([['file', csvBlob('a,b')]])));
    expect(res.status).toBe(429);
  });

  it('returns 400 when no file in form', async () => {
    const res = await POST(makeRequest(new Map()));
    expect(res.status).toBe(400);
  });

  it('returns 400 when CSV is empty (header only)', async () => {
    const res = await POST(makeRequest(new Map([['file', csvBlob(headerLine)]])));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('empty');
  });

  it('returns 400 when CSV exceeds 500 rows', async () => {
    const rows = Array.from({ length: 501 }, (_, i) => `${i},s,2010-01-01,MALE,PRIMARY,c1`);
    const csv = `${headerLine}\n${rows.join('\n')}`;
    const res = await POST(makeRequest(new Map([['file', csvBlob(csv)]])));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain('500');
  });

  it('rejects row with invalid gender', async () => {
    mocks.mockClassFind.mockReturnValue(chainSelect([{ _id: 'class1', level: 'PRIMARY', name: 'Y7A' }]));
    const csv = `${headerLine}\nJohn,Doe,2010-05-15,INVALID,PRIMARY,class1`;
    const res = await POST(makeRequest(new Map([['file', csvBlob(csv)]])));
    const body = await res.json();
    expect(body.data.errors).toHaveLength(1);
    expect(body.data.errors[0].row).toBe(2);
    expect(body.data.created).toBe(0);
  });

  it('rejects row with class not found', async () => {
    mocks.mockClassFind.mockReturnValue(chainSelect([]));
    const csv = `${headerLine}\n${validRow}`;
    const res = await POST(makeRequest(new Map([['file', csvBlob(csv)]])));
    const body = await res.json();
    expect(body.data.errors[0].errors[0]).toContain('not found');
  });

  it('rejects row with level mismatch', async () => {
    mocks.mockClassFind.mockReturnValue(chainSelect([{ _id: 'class1', level: 'PRIMARY', name: 'Y7A' }]));
    const csv = `${headerLine}\nJohn,Doe,2010-05-15,MALE,SECONDARY,class1`;
    const res = await POST(makeRequest(new Map([['file', csvBlob(csv)]])));
    const body = await res.json();
    expect(body.data.errors[0].errors[0]).toContain('does not match');
  });

  it('imports valid rows successfully', async () => {
    mocks.mockClassFind.mockReturnValue(chainSelect([{ _id: 'class1', level: 'PRIMARY', name: 'Y7A' }]));
    mocks.mockInsertMany.mockResolvedValueOnce([{ _id: 's1' }, { _id: 's2' }]);

    const csv = `${headerLine}\n${validRow}\nJane,Doe,2011-03-10,FEMALE,PRIMARY,class1`;
    const res = await POST(makeRequest(new Map([['file', csvBlob(csv)]])));
    const body = await res.json();
    expect(body.data.created).toBe(2);
    expect(body.data.errors).toHaveLength(0);
  });

  it('skips empty rows (no firstName and no lastName)', async () => {
    mocks.mockClassFind.mockReturnValue(chainSelect([{ _id: 'class1', level: 'PRIMARY', name: 'Y7A' }]));
    mocks.mockInsertMany.mockResolvedValueOnce([{ _id: 's1' }, { _id: 's2' }]);

    const csv = `${headerLine}\n${validRow}\n,,\nJane,Doe,2011-03-10,FEMALE,PRIMARY,class1`;
    const res = await POST(makeRequest(new Map([['file', csvBlob(csv)]])));
    const body = await res.json();
    expect(body.data.created).toBe(2);
    expect(body.data.skipped).toBe(1);
  });

  it('populates guardians array when guardian fields present', async () => {
    mocks.mockClassFind.mockReturnValue(chainSelect([{ _id: 'class1', level: 'PRIMARY', name: 'Y7A' }]));
    mocks.mockInsertMany.mockImplementationOnce(async (docs: Record<string, unknown>[]) => docs);

    const csv = `${headerLine},guardianname,guardianrelationship,guardianphone,guardianemail\n${validRow},Jane Doe,Mother,+2348012345678,jane@email.com`;
    const res = await POST(makeRequest(new Map([['file', csvBlob(csv)]])));
    await res.json();
    const doc = mocks.mockInsertMany.mock.calls[0][0][0];
    expect(doc.guardians).toHaveLength(1);
    expect(doc.guardians[0].name).toBe('Jane Doe');
    expect(doc.guardians[0].relationship).toBe('Mother');
  });

  it('returns 403 on tenant mismatch', async () => {
    mockGetSchoolId.mockReturnValueOnce(null);

    const res = await POST(makeRequest(new Map([['file', csvBlob('a,b')]])));
    expect(res.status).toBe(403);
  });
});
