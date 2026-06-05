import express from 'express';

const app = express();
const PORT = parseInt(process.env.PORT || process.env.PDF_CONVERTER_PORT || '3001', 10);

app.use(express.json({ limit: '10mb' }));

app.post('/convert', async (req, res) => {
  try {
    const { html } = req.body;

    if (!html || typeof html !== 'string' || html.length < 50) {
      return res.status(400).json({ error: 'Invalid or missing HTML' });
    }

    const { generatePdf } = await import('../lib/reportCard/generatePdf');
    const pdf = await generatePdf(html);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdf.length.toString(),
    });
    res.send(Buffer.from(pdf));
  } catch (err) {
    console.error('PDF conversion failed:', err);
    res.status(500).json({ error: 'PDF generation failed' });
  }
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`PDF converter listening on port ${PORT}`);
});
