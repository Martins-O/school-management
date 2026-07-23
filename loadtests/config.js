// k6 shared configuration
// Run with: k6 run loadtests/config.js

export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

// Auth credentials for load testing (use a test school, NOT production)
export const TEST_USER = {
  email: __ENV.TEST_USER_EMAIL || 'admin@test-school.com',
  password: __ENV.TEST_USER_PASSWORD || 'TestPassword123!',
  slug: __ENV.TEST_SCHOOL_SLUG || 'test-school',
};

// Thresholds — fail the test if these are exceeded
export const DEFAULT_THRESHOLDS = {
  http_req_duration: ['p(95)<500', 'p(99)<1500'],
  http_req_failed: ['rate<0.05'],
  http_reqs: ['rate>10'],
};

// Stages for different load profiles
export const SMOKE_STAGES = [
  { duration: '10s', target: 5 },
  { duration: '20s', target: 5 },
  { duration: '5s', target: 0 },
];

export const LOAD_STAGES = [
  { duration: '30s', target: 20 },
  { duration: '1m', target: 20 },
  { duration: '30s', target: 50 },
  { duration: '1m', target: 50 },
  { duration: '30s', target: 0 },
];

export const STRESS_STAGES = [
  { duration: '30s', target: 20 },
  { duration: '1m', target: 50 },
  { duration: '30s', target: 100 },
  { duration: '2m', target: 100 },
  { duration: '30s', target: 50 },
  { duration: '1m', target: 20 },
  { duration: '30s', target: 0 },
];
