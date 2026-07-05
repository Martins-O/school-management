import { describe, it, expect } from 'vitest';
import {
  apiSuccess,
  apiCreated,
  apiError,
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiConflict,
  apiTooMany,
  apiServerError,
} from '../response';

async function parseResponse(res: Response) {
  return { status: res.status, body: await res.json() };
}

describe('apiSuccess', () => {
  it('returns 200 with data wrapped in success envelope', async () => {
    const res = apiSuccess({ id: 'abc' });
    const { status, body } = await parseResponse(res);
    expect(status).toBe(200);
    expect(body).toEqual({ success: true, data: { id: 'abc' } });
  });

  it('accepts custom status code', async () => {
    const res = apiSuccess('ok', 201);
    expect(res.status).toBe(201);
  });
});

describe('apiCreated', () => {
  it('returns 201 with data', async () => {
    const res = apiCreated({ id: 'new' });
    const { status, body } = await parseResponse(res);
    expect(status).toBe(201);
    expect(body.success).toBe(true);
    expect(body.data).toEqual({ id: 'new' });
  });
});

describe('apiError', () => {
  it('returns 400 with error message by default', async () => {
    const res = apiError('Something went wrong');
    const { status, body } = await parseResponse(res);
    expect(status).toBe(400);
    expect(body).toEqual({ success: false, error: 'Something went wrong' });
  });

  it('accepts custom status and optional code', async () => {
    const res = apiError('Not found', 404, 'RESOURCE_MISSING');
    const { status, body } = await parseResponse(res);
    expect(status).toBe(404);
    expect(body).toEqual({ success: false, error: 'Not found', code: 'RESOURCE_MISSING' });
  });

  it('omits code when not provided', async () => {
    const res = apiError('Error');
    const body = await res.json();
    expect(body).not.toHaveProperty('code');
  });
});

describe('apiBadRequest', () => {
  it('returns 400', async () => {
    const res = apiBadRequest('Invalid input', 'VALIDATION');
    const { status, body } = await parseResponse(res);
    expect(status).toBe(400);
    expect(body.error).toBe('Invalid input');
    expect(body.code).toBe('VALIDATION');
  });
});

describe('apiUnauthorized', () => {
  it('returns 401 with default message', async () => {
    const res = apiUnauthorized();
    const { status, body } = await parseResponse(res);
    expect(status).toBe(401);
    expect(body.error).toBe('Unauthorized');
  });

  it('accepts custom message and code', async () => {
    const res = apiUnauthorized('Login required', 'NO_SESSION');
    const body = await res.json();
    expect(body.code).toBe('NO_SESSION');
  });
});

describe('apiForbidden', () => {
  it('returns 403 with default message', async () => {
    const res = apiForbidden();
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBe('Forbidden');
  });
});

describe('apiNotFound', () => {
  it('returns 404 with default message', async () => {
    const res = apiNotFound();
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe('Not found');
  });
});

describe('apiConflict', () => {
  it('returns 409 with default message', async () => {
    const res = apiConflict();
    expect(res.status).toBe(409);
    const body = await res.json();
    expect(body.error).toBe('Conflict');
  });
});

describe('apiTooMany', () => {
  it('returns 429 with default message', async () => {
    const res = apiTooMany();
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error).toBe('Too many requests');
  });
});

describe('apiServerError', () => {
  it('returns 500 with default message', async () => {
    const res = apiServerError();
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe('Internal server error');
    expect(body).not.toHaveProperty('code');
  });
});
