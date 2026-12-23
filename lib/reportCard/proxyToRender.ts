export async function proxyToRender(html: string): Promise<Buffer> {
  const url = process.env.RENDER_PDF_URL;
  if (!url) {
    throw new Error('RENDER_PDF_URL environment variable is not set. Configure it in your Vercel project dashboard.');
  }

  const token = process.env.PDF_SERVICE_TOKEN;
  if (!token) {
    throw new Error('PDF_SERVICE_TOKEN environment variable is not set. It must match the token configured on the render service.');
  }

  const res = await fetch(`${url}/convert`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // The render service is a publicly-reachable browser; it rejects requests
      // without this shared secret.
      Authorization: `Bearer ${token}`,
    },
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