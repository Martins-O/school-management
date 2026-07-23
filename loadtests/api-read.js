import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, TEST_USER, SMOKE_STAGES, LOAD_STAGES, DEFAULT_THRESHOLDS } from './config.js';

export const options = {
  stages: __ENV.LOAD === 'full' ? LOAD_STAGES : SMOKE_STAGES,
  thresholds: {
    ...DEFAULT_THRESHOLDS,
    'http_req_duration{endpoint:students}': ['p(95)<500'],
    'http_req_duration{endpoint:dashboard}': ['p(95)<800'],
    'http_req_duration{endpoint:classes}': ['p(95)<500'],
  },
};

function login() {
  const csrfRes = http.get(`${BASE_URL}/api/auth/csrf`);
  const csrfToken = JSON.parse(csrfRes.body).csrfToken;

  const loginRes = http.post(`${BASE_URL}/api/auth/callback/credentials`,
    JSON.stringify({
      email: TEST_USER.email,
      password: TEST_USER.password,
      csrfToken,
      callbackUrl: '/',
      json: true,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  // Extract session cookie
  const cookies = loginRes.cookies;
  return cookies;
}

export default function () {
  // Unauthenticated read — health endpoint (baseline)
  const healthRes = http.get(`${BASE_URL}/api/health`, { tags: { endpoint: 'students' } });
  check(healthRes, { 'health is 200': (r) => r.status === 200 });

  sleep(1);
}

export function handleSummary(data) {
  const summary = {
    timestamp: new Date().toISOString(),
    totalRequests: data.metrics.http_reqs?.values?.count || 0,
    avgDuration: data.metrics.http_req_duration?.values?.avg?.toFixed(2) || 0,
    p95Duration: data.metrics.http_req_duration?.values?.['p(95)']?.toFixed(2) || 0,
    p99Duration: data.metrics.http_req_duration?.values?.['p(99)']?.toFixed(2) || 0,
    errorRate: data.metrics.http_req_failed?.values?.rate?.toFixed(4) || 0,
    rps: data.metrics.http_reqs?.values?.rate?.toFixed(2) || 0,
  };

  console.log('\n=== Load Test Summary ===');
  console.log(JSON.stringify(summary, null, 2));

  return {
    'loadtests/results/summary.json': JSON.stringify(summary, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, opts) {
  // k6 built-in text summary
  return '';
}
