/**
 * Pure helpers for student import files (CSV only).
 * CSV is parsed with a quote-aware parser.
 */

export const REQUIRED_IMPORT_COLUMNS = [
  'firstname',
  'lastname',
  'dateofbirth',
  'gender',
  'level',
] as const;

export const OPTIONAL_IMPORT_COLUMNS = [
  'classid',
  'classname',
  'status',
  'enrollmentdate',
  'guardianname',
  'guardianrelationship',
  'guardianphone',
  'guardianemail',
] as const;

export const ALL_IMPORT_COLUMNS = [
  ...REQUIRED_IMPORT_COLUMNS,
  ...OPTIONAL_IMPORT_COLUMNS,
];

export const IMPORT_TEMPLATE_CSV = [
  ALL_IMPORT_COLUMNS.join(','),
  'Ada,Okafor,2012-04-18,FEMALE,PRIMARY,,Primary 1A,ACTIVE,2025-09-01,Chidi Okafor,Father,+2348012345678,chidi@example.com',
  'Tunde,Bello,2010-11-02,MALE,SECONDARY,,Year 7A,ACTIVE,2025-09-01,Fatima Bello,Mother,+2348098765432,',
].join('\n');

export function normalizeHeaderCell(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/** Parse CSV text into rows of cells. Handles quotes, commas and new lines in quotes. */
export function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      // Keep rows such as ",," so the importer can report them as skipped
      // empty rows. Ignore truly blank lines.
      if (row.length > 1 || row.some((value) => value !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell !== '' || row.length > 0) {
    row.push(cell.trim());
    if (row.length > 1 || row.some((value) => value !== '')) rows.push(row);
  }

  return rows;
}

export interface ImportTable {
  header: string[];
  rows: Record<string, string>[];
}

/** Turn a raw cell matrix into objects keyed by normalized header names. */
export function matrixToImportTable(matrix: string[][]): ImportTable {
  if (matrix.length === 0) return { header: [], rows: [] };

  const header = matrix[0].map(normalizeHeaderCell);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const values = matrix[i];
    if (!values) continue;
    const row: Record<string, string> = {};
    for (let j = 0; j < header.length; j += 1) {
      if (!header[j]) continue;
      row[header[j]] = (values[j] ?? '').trim();
    }
    rows.push(row);
  }

  return { header, rows };
}

/** Return a detailed problem when the header row is not usable. */
export function validateImportHeader(header: string[]): string | null {
  if (header.length === 0) {
    return 'The file is empty. Add a header row with: firstname, lastname, dateofbirth, gender, level and classid (or classname).';
  }

  const has = (name: string) => header.includes(name);
  const missing: string[] = REQUIRED_IMPORT_COLUMNS.filter((col) => !has(col));

  if (!has('classid') && !has('classname')) {
    missing.push('classid (or classname)');
  }

  if (missing.length > 0) {
    return `Missing required column(s): ${missing.join(', ')}. The first row must be a header with these columns: firstname, lastname, dateofbirth, gender, level and classid (or classname). Download the template for a ready-to-edit example.`;
  }

  return null;
}
