import { vi } from 'vitest';

vi.mock('next/server', () => ({
  NextRequest: class MockNextRequest {
    readonly nextUrl: URL;
    readonly headers: Headers;
    readonly url: string;
    readonly method: string;
    private _body: string | null;

    constructor(input: string | URL, init?: RequestInit & { headers?: HeadersInit }) {
      this.url = typeof input === 'string' ? input : input.href;
      this.nextUrl = new URL(this.url);
      this.method = init?.method ?? 'GET';
      this.headers = new Headers(init?.headers);
      this._body = init?.body as string | null ?? null;
    }

    async json<T = unknown>(): Promise<T> {
      return this._body ? JSON.parse(this._body) : {} as T;
    }

    async formData(): Promise<FormData> {
      return new FormData();
    }

    text(): string {
      return this._body ?? '';
    }
  },
  NextResponse: {
    json: (data: unknown, init?: ResponseInit & { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => data,
      headers: new Headers(init?.headers as HeadersInit),
      text: async () => JSON.stringify(data),
    }),
  },
}));

export function mockAdminSession(schoolId: string, userId = 'admin1') {
  return {
    user: { id: userId, schoolId, role: 'ADMIN' as const, email: 'admin@test.edu' },
    expires: '2099-01-01',
  };
}

export function mockTeacherSession(schoolId: string, userId = 'teacher1') {
  return {
    user: { id: userId, schoolId, role: 'TEACHER' as const, email: 'teacher@test.edu' },
    expires: '2099-01-01',
  };
}
