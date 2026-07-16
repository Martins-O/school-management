import { buildIdCardHtml, IdCardData } from './htmlTemplate';

async function launchBrowser() {
  const puppeteer = await import('puppeteer-core');
  const chromium = await import('@sparticuz/chromium');

  return puppeteer.default.launch({
    args: chromium.default.args,
    executablePath: await chromium.default.executablePath(),
    defaultViewport: { width: 1920, height: 1080 },
  });
}

export async function generateSingleIdCard(student: IdCardData): Promise<Buffer> {
  const html = buildIdCardHtml(student);
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdf = await page.pdf({
      width: '90mm',
      height: '60mm',
      printBackground: true,
      margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

export async function generateBulkIdCards(students: IdCardData[]): Promise<Buffer> {
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();

    const cardsHtml = students.map((s) => buildIdCardHtml(s)).join('');
    const combinedHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; }
  .page { width: 210mm; height: 297mm; padding: 10mm; page-break-after: always; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 5mm; }
  .page:last-child { page-break-after: auto; }
</style>
</head>
<body>
<div class="page">
${cardsHtml}
</div>
</body>
</html>`;

    await page.setContent(combinedHtml, { waitUntil: 'load' });
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
