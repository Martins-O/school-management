const MAX_BODY_SIZE = 1024 * 1024;
const MAX_URL_LENGTH = 2048;
const MAX_HEADER_SIZE = 8192;

export function validateRequestSize(request: Request): { valid: boolean; error?: string } {
  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength, 10) > MAX_BODY_SIZE) {
    return { valid: false, error: `Request body too large. Maximum size: ${MAX_BODY_SIZE / 1024 / 1024}MB` };
  }

  const url = request.url;
  if (url.length > MAX_URL_LENGTH) {
    return { valid: false, error: `URL too long. Maximum length: ${MAX_URL_LENGTH} characters` };
  }

  return { valid: true };
}

export function validateContentType(
  request: Request,
  allowedTypes: string[],
): { valid: boolean; error?: string } {
  const contentType = request.headers.get('content-type');
  if (!contentType) {
    return { valid: false, error: 'Content-Type header is required' };
  }

  const isAllowed = allowedTypes.some((type) => contentType.includes(type));
  if (!isAllowed) {
    return { valid: false, error: `Invalid Content-Type. Allowed: ${allowedTypes.join(', ')}` };
  }

  return { valid: true };
}

export function validateMethod(
  method: string,
  allowedMethods: string[],
): { valid: boolean; error?: string } {
  if (!allowedMethods.includes(method)) {
    return { valid: false, error: `Method ${method} not allowed. Allowed: ${allowedMethods.join(', ')}` };
  }
  return { valid: true };
}
