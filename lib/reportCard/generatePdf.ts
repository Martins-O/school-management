/**
 * Block Chromium from reaching anything that is not part of the rendered
 * document itself.
 *
 * The renderer executes JavaScript and fetches every subresource in the HTML it
 * is given. Without this, a malicious document can reach the cloud metadata
 * endpoint (169.254.169.254), the private network, or `file://` — a full SSRF
 * from inside the render container.
 */
function isBlockedUrl(rawUrl: string): boolean {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return true; // Unparseable — deny.
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:' && url.protocol !== 'data:') {
    return true; // file:, blob:, ftp:, etc.
  }

  if (url.protocol === 'data:') return false;

  const host = url.hostname.toLowerCase();

  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal')) {
    return true;
  }

  // Cloud metadata endpoints.
  if (host === '169.254.169.254' || host === 'metadata.google.internal') {
    return true;
  }

  const ipMatch = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipMatch) {
    const [a, b] = [Number(ipMatch[1]), Number(ipMatch[2])];
    // Loopback, link-local, and RFC1918 private ranges.
    if (a === 127 || a === 0 || a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
  }

  return false;
}

export async function generatePdf(html: string, timeoutMs = 20_000): Promise<Buffer> {
  const puppeteer = await import('puppeteer-core');
  const chromium = await import('@sparticuz/chromium');

  const browser = await puppeteer.default.launch({
    args: chromium.default.args,
    executablePath: await chromium.default.executablePath(),
    defaultViewport: { width: 1920, height: 1080 },
  });

  try {
    const page = await browser.newPage();

    // Egress control: abort anything that isn't a plain web request.
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      if (isBlockedUrl(request.url())) {
        void request.abort();
      } else {
        void request.continue();
      }
    });

    // Defuse inline scripts and outbound connections inside the document.
    await page.setJavaScriptEnabled(false);
    await page.setExtraHTTPHeaders({ 'X-Content-Type-Options': 'nosniff' });

    await page.setContent(html, { waitUntil: 'load', timeout: timeoutMs });

    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}