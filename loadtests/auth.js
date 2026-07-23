import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, TEST_USER, SMOKE_STAGES, LOAD_STAGES, DEFAULT_THRESHOLDS } from './config.js';

export const options = {
  stages: __ENV.LOAD === 'full' ? LOAD_STAGES : SMOKE_STAGES,
  thresholds: {
    ...DEFAULT_THRESHOLDS,
    'http_req_duration{endpoint:login}': ['p(95)<800'],
  },
};

export default function () {
  // Test login via NextAuth credentials callback
  const payload = JSON.stringify({
    email: TEST_USER.email,
    password: TEST_USER.password,
    csrfToken: '',
    callbackUrl: '/',
    json: true,
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint: 'login' },
  };

  const res = http.post(`${BASE_URL}/api/auth/callback/credentials`, payload, params);

  check(res, {
    'login returns 200 or 302': (r) => r.status === 200 || r.status === 302,
    'login response time OK': (r) => r.timings.duration < 1000,
  });

  sleep(2);
}

export function setup() {
  // Warm up the endpoint
  http.get(`${BASE_URL}/api/auth/csrf`);
}
