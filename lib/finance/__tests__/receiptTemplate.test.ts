import { describe, it, expect } from 'vitest';
import { buildPaymentReceiptHtml, buildFinalReceiptHtml } from '@/lib/finance/receiptTemplate';

describe('buildPaymentReceiptHtml', () => {
  const params = {
    schoolName: 'Brightfuture',
    studentName: 'Jane Doe',
    description: 'Tuition Fee',
    currency: 'GBP',
    amountPaid: 100,
    totalAmount: 500,
    balance: 400,
    paidAt: '2025-10-01',
    receiptNumber: 'R-1',
  };

  it('includes key fields', () => {
    const html = buildPaymentReceiptHtml(params);
    expect(html).toContain('Payment Receipt');
    expect(html).toContain('Brightfuture');
    expect(html).toContain('Jane Doe');
    expect(html).toContain('Tuition Fee');
    expect(html).toContain('GBP 100.00');
    expect(html).toContain('GBP 500.00');
    expect(html).toContain('GBP 400.00');
    expect(html).toContain('R-1');
    expect(html).toContain('2025-10-01');
  });

  it('formats amounts to two decimals', () => {
    const html = buildPaymentReceiptHtml({ ...params, amountPaid: 50.5 });
    expect(html).toContain('GBP 50.50');
  });
});

describe('buildFinalReceiptHtml', () => {
  const params = {
    schoolName: 'Brightfuture',
    studentName: 'Jane Doe',
    description: 'Tuition Fee',
    currency: 'GBP',
    totalAmount: 500,
    totalPaid: 300,
    balance: 200,
    payments: [
      { amount: 100, paidAt: '2025-09-01' },
      { amount: 200, paidAt: '2025-10-01' },
    ],
    receiptNumber: 'R-2',
  };

  it('includes payment rows and totals', () => {
    const html = buildFinalReceiptHtml(params);
    expect(html).toContain('Final Receipt');
    expect(html).toContain('2025-09-01');
    expect(html).toContain('2025-10-01');
    expect(html).toContain('GBP 100.00');
    expect(html).toContain('GBP 200.00');
    expect(html).toContain('GBP 500.00');
    expect(html).toContain('GBP 300.00');
    expect(html).toContain('GBP 200.00');
    expect(html).toContain('R-2');
  });

  it('handles empty payments list', () => {
    const html = buildFinalReceiptHtml({ ...params, payments: [] });
    expect(html).toContain('Final Receipt');
    expect(html).toContain('<tbody></tbody>');
  });
});
