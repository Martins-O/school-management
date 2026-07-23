import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, SMOKE_STAGES, LOAD_STAGES, DEFAULT_THRESHOLDS } from './config.js';

export const options = {
  stages: __ENV.LOAD === 'full' ? LOAD_STAGES : SMOKE_STAGES,
  thresholds: {
    ...DEFAULT_THRESHOLDS,
    'http_req_duration{endpoint:health}': ['p(95)<100'],
    'http_req_duration{endpoint:health-db}': ['p(95)<200'],
  },
};

export default function () {
  // Liveness
  const res = http.get(`${BASE_URL}/api/health`, { tags: { endpoint: 'health' } });
  check(res, {
    'health status is 200': (r) => r.status === 200,
    'health has correct content-type': (r) => r.headers['Content-Type']?.includes('application/json'),
    'health body has status ok': (r) => JSON.parse(r.body).data.status === 'ok',
  });

  sleep(0.5);

  // Readiness (DB probe)
  const dbRes = http.get(`${BASE_URL}/api/health?probe=db`, { tags: { endpoint: 'health-db' } });
  check(dbRes, {
    'health-db status is 200 or 503': (r) => r.status === 200 || r.status === 503,
    'health-db body has db field': (r) => {
      const body = JSON.parse(r.body);
      return body.data.db === 'connected' || body.data.db === 'disconnected' || body.data.db === 'unreachable';
    },
  });

  sleep(1);
}
