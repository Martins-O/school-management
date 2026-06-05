import { describe, it, expect } from 'vitest';
import {
  reportCardTemplateSchema,
  reportCardQuerySchema,
  bulkExportSchema,
} from '@/lib/validation/reportCard';

describe('reportCardTemplateSchema', () => {
  it('accepts valid template with defaults', () => {
    const result = reportCardTemplateSchema.safeParse({
      headerText: 'My School Report Card',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.columnLabels.subject).toBe('Subject');
      expect(result.data.columnLabels.score).toBe('Score');
      expect(result.data.columnLabels.grade).toBe('Grade');
      expect(result.data.columnLabels.remarks).toBe('Remarks');
      expect(result.data.showAttendanceSummary).toBe(true);
    }
  });

  it('accepts full custom template', () => {
    const result = reportCardTemplateSchema.safeParse({
      logoUrl: 'https://example.com/logo.png',
      headerText: 'School Report',
      footerText: 'Confidential',
      columnLabels: {
        subject: 'Course',
        score: 'Mark',
        grade: 'Letter',
        remarks: 'Comment',
      },
      showAttendanceSummary: false,
    });
    expect(result.success).toBe(true);
  });

  it('rejects empty headerText', () => {
    const result = reportCardTemplateSchema.safeParse({ headerText: '' });
    expect(result.success).toBe(false);
  });

  it('rejects headerText over 200 characters', () => {
    const result = reportCardTemplateSchema.safeParse({ headerText: 'x'.repeat(201) });
    expect(result.success).toBe(false);
  });

  it('rejects column label over 50 characters', () => {
    const result = reportCardTemplateSchema.safeParse({
      headerText: 'Valid',
      columnLabels: { subject: 'x'.repeat(51) },
    });
    expect(result.success).toBe(false);
  });

  it('accepts null logoUrl', () => {
    const result = reportCardTemplateSchema.safeParse({
      headerText: 'Valid',
      logoUrl: null,
    });
    expect(result.success).toBe(true);
  });

  it('accepts empty footerText', () => {
    const result = reportCardTemplateSchema.safeParse({
      headerText: 'Valid',
      footerText: '',
    });
    expect(result.success).toBe(true);
  });
});

describe('reportCardQuerySchema', () => {
  it('accepts valid term and academicYear', () => {
    const result = reportCardQuerySchema.safeParse({
      term: 'Term 1',
      academicYear: '2025/2026',
    });
    expect(result.success).toBe(true);
  });

  it('rejects missing term', () => {
    const result = reportCardQuerySchema.safeParse({ academicYear: '2025/2026' });
    expect(result.success).toBe(false);
  });

  it('rejects missing academicYear', () => {
    const result = reportCardQuerySchema.safeParse({ term: 'Term 1' });
    expect(result.success).toBe(false);
  });
});

describe('bulkExportSchema', () => {
  const validBulk = {
    classId: '507f1f77bcf86cd799439011',
    term: 'Term 1',
    academicYear: '2025/2026',
  };

  it('accepts valid bulk export params', () => {
    const result = bulkExportSchema.safeParse(validBulk);
    expect(result.success).toBe(true);
  });

  it('rejects invalid classId format', () => {
    const result = bulkExportSchema.safeParse({ ...validBulk, classId: 'bad-id' });
    expect(result.success).toBe(false);
  });

  it('rejects missing classId', () => {
    const result = bulkExportSchema.safeParse({ term: 'Term 1', academicYear: '2025/2026' });
    expect(result.success).toBe(false);
  });

  it('rejects empty term', () => {
    const result = bulkExportSchema.safeParse({ ...validBulk, term: '' });
    expect(result.success).toBe(false);
  });
});
