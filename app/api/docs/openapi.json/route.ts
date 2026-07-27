import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

export async function GET() {
  try {
    const specPath = join(process.cwd(), 'docs', 'openapi.yaml');
    const yamlContent = readFileSync(specPath, 'utf-8');

    const yaml = await import('yaml');
    const spec = yaml.parse(yamlContent);

    return NextResponse.json(spec);
  } catch {
    return NextResponse.json(
      { error: 'OpenAPI spec not found' },
      { status: 500 }
    );
  }
}
