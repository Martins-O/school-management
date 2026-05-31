'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';

interface RecordPaymentModalProps {
  feeId: string;
  feeDescription: string;
  remainingBalance: number;
  currency: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function RecordPaymentModal({
  feeId,
  feeDescription,
  remainingBalance,
  currency,
  onClose,
  onSuccess,
}: RecordPaymentModalProps) {
  const [amount, setAmount] = useState(remainingBalance.toFixed(2));
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  async function handleSubmit() {
    setError('');
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      setError('Enter a valid amount');
      return;
    }
    if (parsed > remainingBalance) {
      setError(`Amount exceeds remaining balance of ${currency} ${remainingBalance.toFixed(2)}`);
      return;
    }

    setPaying(true);
    try {
      const res = await fetch(`/api/finance/fees/${feeId}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: parsed, paidAt: payDate }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Payment failed');
        return;
      }
      onSuccess();
    } catch {
      setError('An error occurred');
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-surface rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
        <h3 className="text-lg font-semibold mb-2">Record Payment</h3>
        <p className="text-sm text-text-secondary mb-1">{feeDescription}</p>
        <p className="text-sm text-text-muted mb-4">
          Remaining balance: <span className="font-semibold text-text-primary">{currency} {remainingBalance.toFixed(2)}</span>
        </p>

        {error && (
          <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Amount</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={remainingBalance}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
              style={{ height: '40px' }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Payment Date</label>
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary"
              style={{ height: '40px' }}
            />
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="secondary" onClick={onClose} disabled={paying}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} loading={paying}>
              {paying ? 'Recording...' : 'Confirm Payment'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
