'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, ShieldAlert, ChevronDown, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { RecordPaymentModal } from '@/components/modules/finance/RecordPaymentModal';

interface Payment {
  _id: string;
  amount: number;
  paidAt: string;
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

interface StudentInfo {
  _id: string;
  firstName: string;
  lastName: string;
  classId?: { _id: string; name: string };
}

export default function StudentLedgerPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const params = useParams();
  const router = useRouter();
  const studentId = params.id as string;

  const [student, setStudent] = useState<StudentInfo | null>(null);
  const [fees, setFees] = useState<Fee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [receiptLoading, setReceiptLoading] = useState<string | null>(null);

  async function downloadReceipt(feeId: string, paymentIndex?: number) {
    setReceiptLoading(feeId + (paymentIndex !== undefined ? `-${paymentIndex}` : '-final'));
    try {
      const res = await fetch(`/api/finance/fees/${feeId}/receipt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentIndex !== undefined ? { paymentIndex } : {}),
      });
      if (!res.ok) {
        setError('Failed to generate receipt');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = paymentIndex !== undefined ? `receipt-${feeId}-${paymentIndex + 1}.pdf` : `final-receipt-${feeId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to generate receipt');
    } finally {
      setReceiptLoading(null);
    }
  }

  const [payModal, setPayModal] = useState<{
    feeId: string;
    description: string;
    remaining: number;
    currency: string;
  } | null>(null);

  useEffect(() => {
    if (!isAdmin) { setLoading(false); return; }

    async function load() {
      try {
        const [studentRes, feeRes] = await Promise.all([
          fetch(`/api/students/${studentId}`),
          fetch(`/api/finance/fees?studentId=${studentId}&limit=100`),
        ]);

        const studentJson = await studentRes.json();
        const studentData = studentJson?.data;
        const s = studentData?.student;
        if (studentJson?.success && s) {
          setStudent({
            _id: s._id,
            firstName: s.firstName,
            lastName: s.lastName,
            classId: { _id: s.classId, name: studentData.className ?? s.classId },
          });
        }

        const feeJson = await feeRes.json();
        if (feeJson.success) setFees(feeJson.data.fees);
        else setError(feeJson.error || 'Failed to load');
      } catch {
        setError('Failed to load');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [studentId, isAdmin]);

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access Restricted"
        description="Finance management is available to administrators only."
      />
    );
  }

  if (loading) {
    return (
      <div>
        <div className="mb-6">
          <LoadingSkeleton lines={2} />
        </div>
      </div>
    );
  }

  const statusBadge = (status: string) => {
    const variantMap: Record<string, 'success' | 'warning' | 'danger'> = {
      UNPAID: 'danger',
      PARTIAL: 'warning',
      PAID: 'success',
    };
    return <Badge variant={variantMap[status] || 'neutral'}>{status}</Badge>;
  };

  function toggleExpand(id: string) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  return (
    <div>
      <button
        onClick={() => router.push('/finance/outstanding')}
        className="flex items-center gap-1 text-sm text-text-muted hover:text-text-primary mb-4"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Outstanding
      </button>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">{success}</div>
      )}

      {/* Student header */}
      {student && (
        <div className="mb-6">
          <h1 className="font-heading text-2xl font-bold text-text-primary">
            {student.firstName} {student.lastName}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            {student.classId && (
              <Badge variant="info">{student.classId.name}</Badge>
            )}
            <span className="text-sm text-text-muted">Student Fee Ledger</span>
          </div>
        </div>
      )}

      {fees.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title="No Invoices"
          description="This student has no fee invoices."
        />
      ) : (
        <Card padding={false}>
          <div className="overflow-hidden">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-background">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider w-8" />
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Description</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Due Date</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider">Paid</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider">Balance</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {fees.map((fee) => {
                  const totalPaid = fee.payments.reduce((s, p) => s + p.amount, 0);
                  const balance = fee.amount - totalPaid;
                  const isExpanded = expandedId === fee._id;

                  return (
                    <tr key={fee._id} className="group">
                      <td className="px-4 py-3">
                        {fee.payments.length > 0 && (
                          <button
                            onClick={() => toggleExpand(fee._id)}
                            className="text-text-muted hover:text-text-primary"
                          >
                            {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-sm font-medium text-text-primary">{fee.description}</p>
                        <p className="text-xs text-text-muted">{fee.term} {fee.academicYear}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium text-text-primary">
                        {fee.currency} {fee.amount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-text-secondary">
                        {new Date(fee.dueDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right text-sm text-success">
                        {fee.currency} {totalPaid.toFixed(2)}
                      </td>
                      <td className={`px-4 py-3 whitespace-nowrap text-right text-sm font-semibold ${
                        balance > 0 ? 'text-danger' : 'text-success'
                      }`}>
                        {fee.currency} {balance.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-center">{statusBadge(fee.status)}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {fee.payments.length > 0 && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => downloadReceipt(fee._id)}
                            disabled={receiptLoading === `${fee._id}-final`}
                          >
                            {receiptLoading === `${fee._id}-final` ? 'Generating...' : 'Final Receipt'}
                          </Button>
                        )}
                        {fee.status !== 'PAID' && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              setPayModal({
                                feeId: fee._id,
                                description: fee.description,
                                remaining: balance,
                                currency: fee.currency,
                              })
                            }
                          >
                            Pay
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Expanded payment history */}
      {expandedId && (
        <Card className="mt-2">
          <h4 className="text-sm font-semibold text-text-secondary mb-3">Payment History</h4>
          {fees
            .find((f) => f._id === expandedId)
            ?.payments.map((p, idx) => (
              <div key={p._id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <span className="text-sm text-text-secondary">{new Date(p.paidAt).toLocaleDateString()}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-text-primary">
                    {fees.find((f) => f._id === expandedId)?.currency} {p.amount.toFixed(2)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => downloadReceipt(expandedId!, idx)}
                    disabled={receiptLoading === `${expandedId}-${idx}`}
                  >
                    {receiptLoading === `${expandedId}-${idx}` ? 'Generating...' : 'Receipt'}
                  </Button>
                </div>
              </div>
            ))}
        </Card>
      )}

      {payModal && (
        <RecordPaymentModal
          feeId={payModal.feeId}
          feeDescription={payModal.description}
          remainingBalance={payModal.remaining}
          currency={payModal.currency}
          onClose={() => setPayModal(null)}
          onSuccess={() => {
            setPayModal(null);
            setSuccess('Payment recorded successfully');
            fetch(`/api/finance/fees?studentId=${studentId}&limit=100`)
              .then((r) => r.json())
              .then((j) => { if (j.success) setFees(j.data.fees); })
              .catch(() => setError('Failed to refresh invoices'));
          }}
        />
      )}
    </div>
  );
}
