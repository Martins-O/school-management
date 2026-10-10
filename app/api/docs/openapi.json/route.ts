import { NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parse as parseYaml } from 'yaml';
import { logger } from '@/lib/logger';
import { apiNotFound, apiServerError } from '@/lib/api/response';

type Spec = Record<string, unknown> | null;

/**
 * Parsed once per process rather than on every request. The previous version
 * re-read and re-parsed a 31 KB YAML file on each hit, and swallowed the parse
 * error into a 500 with a non-conforming `{ error }` body.
 */
let cached: Spec;
let loadAttempted = false;

function loadSpec(): Spec {
  if (loadAttempted) return cached;
  loadAttempted = true;

  try {
    const specPath = join(process.cwd(), 'docs', 'openapi.yaml');
    const yamlContent = readFileSync(specPath, 'utf-8');
    cached = parseYaml(yamlContent) as Record<string, unknown>;
  } catch (error) {
    logger.error('openapi', 'failed to load OpenAPI spec', error);
    cached = null;
  }

  return cached;
}

export async function GET() {
  const spec = loadSpec();

  if (!spec) return apiNotFound('OpenAPI spec unavailable');

  try {
    return NextResponse.json(spec);
  } catch (error) {
    logger.error('openapi', 'failed to serialise OpenAPI spec', error);
    return apiServerError();
  }
}