export interface SecurityHeaders {
  contentTypeOptions: string;
  frameOptions: string;
  xssProtection: string;
  strictTransportSecurity: string;
  referrerPolicy: string;
  permissionsPolicy: string;
  contentSecurityPolicy: string;
  xRequestId?: string;
}

export function getDefaultSecurityHeaders(): SecurityHeaders {
  return {
    contentTypeOptions: 'nosniff',
    frameOptions: 'DENY',
    xssProtection: '1; mode=block',
    strictTransportSecurity: 'max-age=63072000; includeSubDomains',
    referrerPolicy: 'strict-origin-when-cross-origin',
    permissionsPolicy: 'camera=(), microphone=(), geolocation=()',
    contentSecurityPolicy: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'",
  };
}

export function buildCspHeader(overrides: Record<string, string[]> = {}): string {
  const directives: Record<string, string[]> = {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', 'https:'],
    fontSrc: ["'self'"],
    connectSrc: ["'self'"],
    frameAncestors: ["'none'"],
    formAction: ["'self'"],
    ...overrides,
  };

  return Object.entries(directives)
    .map(([key, values]) => `${key} ${values.join(' ')}`)
    .join('; ');
}
