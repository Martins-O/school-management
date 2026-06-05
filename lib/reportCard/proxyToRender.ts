export async function proxyToRender(html: string): Promise<Buffer> {
  const url = process.env.RENDER_PDF_URL;
  if (!url) {
    throw new Error('RENDER_PDF_URL environment variable is not set. Configure it in your Vercel project dashboard.');
  }

  const res = await fetch(`${url}/convert`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ html }),
    signal: AbortSignal.timeout(60000),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Render PDF service error (${res.status}): ${text}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
