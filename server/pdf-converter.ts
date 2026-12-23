import express from 'express';
import crypto from 'crypto';

const app = express();
const PORT = parseInt(process.env.PORT || process.env.PDF_CONVERTER_PORT || '3001', 10);

/**
 * Bearer token shared with the Next.js app (RENDER_PDF_URL client).
 *
 * This service renders attacker-reachable HTML in a real browser, so it must
 * never be reachable without a secret. It was previously deployed publicly
 * with no auth at all, which allowed SSRF to cloud metadata and unauthenticated
 * exhaustion of the render pool.
 */
const SERVICE_TOKEN = process.env.PDF_SERVICE_TOKEN;

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const RENDER_TIMEOUT_MS = 20_000;
const MAX_CONCURRENT_RENDERS = 4;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 30;

/** Bound how many Chromium processes can run at once. */
let inFlight = 0;

/** Simple fixed-window limiter, keyed by client IP. */
const requestCounts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = requestCounts.get(ip);

  if (!entry || now > entry.resetAt) {
    if (requestCounts.size > 10_000) {
      requestCounts.forEach((v, k) => {
        if (now > v.resetAt) requestCounts.delete(k);
      });
    }
    requestCounts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  entry.count++;
  return entry.count > RATE_LIMIT_MAX;
}

function tokenMatches(provided: string | undefined): boolean {
  if (!SERVICE_TOKEN || !provided) return false;
  const expected = Buffer.from(SERVICE_TOKEN);
  const actual = Buffer.from(provided);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

app.use(express.json({ limit: '4mb' }));

app.use((req, res, next) => {
  if (req.path === '/health') return next();

  if (!SERVICE_TOKEN) {
    // Fail closed: an unconfigured secret must never mean "allow everyone".
    res.status(503).json({ error: 'PDF converter is not configured' });
    return;
  }

  const header = req.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : undefined;

  if (!tokenMatches(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  next();
});

app.post('/convert', async (req, res) => {
  const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';

  if (isRateLimited(ip)) {
    res.status(429).json({ error: 'Too many requests' });
    return;
  }

  if (inFlight >= MAX_CONCURRENT_RENDERS) {
    res.status(503).json({ error: 'Renderer at capacity, try again shortly' });
    return;
  }

  try {
    const { html } = req.body;

    if (!html || typeof html !== 'string' || html.length < 50) {
      res.status(400).json({ error: 'Invalid or missing HTML' });
      return;
    }

    if (Buffer.byteLength(html, 'utf8') > MAX_HTML_BYTES) {
      res.status(413).json({ error: 'HTML document too large' });
      return;
    }

    inFlight++;
    const { generatePdf } = await import('../lib/reportCard/generatePdf');
    const pdf = await generatePdf(html, RENDER_TIMEOUT_MS);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdf.length.toString(),
      'Cache-Control': 'no-store',
    });
    res.send(Buffer.from(pdf));
  } catch (err) {
    console.error('PDF conversion failed:', err);
    res.status(500).json({ error: 'PDF generation failed' });
  } finally {
    inFlight--;
  }
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', configured: Boolean(SERVICE_TOKEN) });
});

app.listen(PORT, () => {
  console.log(`PDF converter listening on port ${PORT}`);
});