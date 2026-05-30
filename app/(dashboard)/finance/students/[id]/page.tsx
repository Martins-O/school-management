'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

interface Payment {
  _id: string;
  amount: number;
  paidAt: string;
  recordedBy: string;
}

interface Fee {
  _id: string;
  feeStructureId: { _id: string; name: string };
  description: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: string;
  payments: Payment[];
  term: string;
  academicYear: string;
}

export default function StudentLedgerPage() {
  const params = useParams();
  const studentId = params.id as string;

  const [fees, setFees] = useState<Fee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [payModal, setPayModal] = useState<{ feeId: string; remaining: number } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]);
  const [paying, setPaying] = useState(false);

  async function fetchFees() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/finance/fees?studentId=${studentId}&limit=100`);
      const json = await res.json();
      if (json.success) setFees(json.data.fees);
      else setError(json.error || 'Failed to load');
    } catch {
      setError('Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchFees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  function openPayModal(fee: Fee) {
    const totalPaid = fee.payments.reduce((s, p) => s + p.amount, 0);
    const remaining = fee.amount - totalPaid;
    setPayModal({ feeId: fee._id, remaining });
    setPayAmount(remaining.toFixed(2));
  }

  async function handlePayment() {
    if (!payModal) return;
    setError('');
    setSuccess('');
    setPaying(true);
    try {
      const amount = parseFloat(payAmount);
      if (isNaN(amount) || amount <= 0) {
        setError('Enter a valid amount');
        return;
      }
      if (amount > payModal.remaining) {
        setError(`Amount exceeds remaining balance of ${payModal.remaining.toFixed(2)}`);
        return;
      }

      const res = await fetch(`/api/finance/fees/${payModal.feeId}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, paidAt: payDate }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Payment failed');
        return;
      }
      setSuccess(`Payment of ${amount} recorded`);
      setPayModal(null);
      fetchFees();
    } catch {
      setError('An error occurred');
    } finally {
      setPaying(false);
    }
  }

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      UNPAID: 'bg-red-100 text-red-800',
      PARTIAL: 'bg-yellow-100 text-yellow-800',
      PAID: 'bg-green-100 text-green-800',
    };
    return <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${colors[status] || ''}`}>{status}</span>;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Student Fee Ledger</h1>
      <p className="text-sm text-gray-500 mb-6">Student ID: {studentId}</p>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">{success}</div>}

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : fees.length === 0 ? (
        <p className="text-gray-500">No invoices for this student.</p>
      ) : (
        <div className="space-y-6">
          {fees.map((fee) => {
            const totalPaid = fee.payments.reduce((s, p) => s + p.amount, 0);
            const remaining = fee.amount - totalPaid;

            return (
              <div key={fee._id} className="rounded-lg border border-gray-200 bg-white p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{fee.description}</h3>
                    <p className="text-sm text-gray-500">
                      {fee.feeStructureId?.name} &middot; {fee.term} {fee.academicYear}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold">
                      {fee.currency} {fee.amount.toFixed(2)}
                    </p>
                    <div className="mt-1">{statusBadge(fee.status)}</div>
                  </div>
                </div>

                <div className="flex gap-6 text-sm mb-4">
                  <div>
                    <span className="text-gray-500">Paid:</span>{' '}
                    <span className="font-semibold text-green-700">{fee.currency} {totalPaid.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Remaining:</span>{' '}
                    <span className="font-semibold text-red-700">{fee.currency} {remaining.toFixed(2)}</span>
                  </div>
                </div>

                {fee.payments.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Payment History</h4>
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="p-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                          <th className="p-2 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fee.payments.map((p) => (
                          <tr key={p._id} className="border-b border-gray-100">
                            <td className="p-2 text-gray-700">{new Date(p.paidAt).toLocaleDateString()}</td>
                            <td className="p-2 text-right text-gray-700">{fee.currency} {p.amount.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {fee.status !== 'PAID' && (
                  <button
                    onClick={() => openPayModal(fee)}
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Record Payment
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {payModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Record Payment</h3>
            <p className="text-sm text-gray-500 mb-4">Remaining balance: {payModal.remaining.toFixed(2)}</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={payModal.remaining}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date</label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setPayModal(null)}
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePayment}
                  disabled={paying}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {paying ? 'Recording...' : 'Record Payment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
