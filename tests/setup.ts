import { vi } from 'vitest';

class MockNextResponse {
  status: number;
  statusText: string;
  ok: boolean;
  headers: Headers;
  private _body: unknown;
  private _isJson: boolean;

  constructor(body?: unknown, init?: ResponseInit & { status?: number }) {
    this.status = init?.status ?? 200;
    this.headers = new Headers(init?.headers as HeadersInit);
    this._body = body;
    this._isJson = false;
    this.ok = this.status >= 200 && this.status < 300;
    this.statusText = this.ok ? 'OK' : '';
  }

  static json(data: unknown, init?: ResponseInit & { status?: number }) {
    const instance = new MockNextResponse(data, init);
    instance._isJson = true;
    return instance;
  }

  async json(): Promise<unknown> {
    if (this._isJson) return this._body;
    if (typeof this._body === 'string') {
      return JSON.parse(this._body);
    }
    return this._body;
  }

  async text(): Promise<string> {
    if (typeof this._body === 'string') return this._body;
    return JSON.stringify(this._body);
  }

  clone(): MockNextResponse {
    const instance = new MockNextResponse(this._body, { status: this.status, headers: this.headers });
    instance._isJson = this._isJson;
    return instance;
  }
}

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
      this._body = (init?.body as string | null) ?? null;
    }

    async json<T = unknown>(): Promise<T> {
      return this._body ? JSON.parse(this._body) : ({} as T);
    }

    async formData(): Promise<FormData> {
      return new FormData();
    }

    text(): string {
      return this._body ?? '';
    }
  },
  NextResponse: MockNextResponse,
}));

vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
