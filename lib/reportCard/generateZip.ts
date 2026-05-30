import JSZip from 'jszip';

export interface PdfEntry {
  filename: string;
  buffer: Buffer;
}

export async function generateZip(entries: PdfEntry[]): Promise<Buffer> {
  const zip = new JSZip();

  for (const entry of entries) {
    zip.file(entry.filename, entry.buffer);
  }

  const blob = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  return Buffer.from(blob);
}
