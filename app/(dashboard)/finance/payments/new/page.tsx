'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { Search, ShieldAlert, ChevronDown, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table } from '@/components/ui/Table';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { RecordPaymentModal } from '@/components/modules/finance/RecordPaymentModal';
import { useClasses } from '@/hooks/useClasses';

interface StudentOption {
  _id: string;
  firstName: string;
  lastName: string;
  classId: string | { _id: string; name: string } | null;
}

interface FeeItem {
  _id: string;
  feeStructureId: string | { _id: string; name: string };
  description: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: string;
  term: string;
  academicYear: string;
  payments: { _id: string; amount: number; paidAt: string }[];
}

export default function RecordPaymentPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const { classes } = useClasses();

  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [search, setSearch] = useState('');
  const [fees, setFees] = useState<FeeItem[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingFees, setLoadingFees] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [payModal, setPayModal] = useState<{
    feeId: string;
    description: string;
    remaining: number;
    currency: string;
  } | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) { setLoadingStudents(false); return; }
    fetch('/api/students?limit=500&status=ACTIVE')
      .then((r) => r.json())
      .then((j) => {
        if (j.success) {
          const raw = j.data.students ?? j.data ?? [];
          const sorted = [...raw].sort((a, b) =>
            `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`)
          );
          setStudents(sorted);
        }
      })
      .catch(() => setError('Failed to load students'))
      .finally(() => setLoadingStudents(false));
  }, [isAdmin]);

  const filteredStudents = useMemo(() => {
    if (!search) return students;
    const q = search.toLowerCase();
    return students.filter((s) => {
      const full = `${s.firstName} ${s.lastName}`.toLowerCase();
      return (
        s.firstName.toLowerCase().includes(q) ||
        s.lastName.toLowerCase().includes(q) ||
        full.includes(q)
      );
    });
  }, [students, search]);

  // Auto-select first match when searching
  useEffect(() => {
    if (search && filteredStudents.length > 0) {
      const currentSelected = filteredStudents.find((s) => s._id === selectedStudentId);
      if (!currentSelected) {
        setSelectedStudentId(filteredStudents[0]._id);
      }
    }
  }, [search, filteredStudents, selectedStudentId]);

  useEffect(() => {
    if (!selectedStudentId) {
      setFees([]);
      return;
    }
    setLoadingFees(true);
    setError('');
    fetch(`/api/finance/fees?studentId=${selectedStudentId}&limit=100`)
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setFees(j.data.fees ?? []);
        else setError(j.error || 'Failed to load fees');
      })
      .catch(() => setError('Failed to load fees'))
      .finally(() => setLoadingFees(false));
  }, [selectedStudentId]);

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access Restricted"
        description="Finance management is available to administrators only."
      />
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

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="pb-6 border-b border-border/80">
        <h1
          className="text-3xl font-extrabold text-text-primary tracking-tight"
          style={{ fontFamily: 'var(--font-dm-serif-display)' }}
        >
          Record Payment
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Select a student to view their fee invoices and record payments.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-2xl bg-success/5 border border-success/25 p-4 text-sm font-medium text-success">
          {success}
        </div>
      )}

      {/* Student selector */}
      <Card className="p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[240px]">
            <Select
              label="Select Student"
              value={selectedStudentId}
              disabled={loadingStudents}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setExpandedId(null);
                setSuccess('');
              }}
              options={[
                { value: '', label: loadingStudents ? 'Loading students...' : 'Choose a student...' },
                ...filteredStudents.map((s) => ({
                  value: s._id,
                  label: `${s.firstName} ${s.lastName}${
                    s.classId
                      ? ` (${
                          typeof s.classId === 'object'
                            ? s.classId.name
                            : classes.find((c) => c._id === s.classId)?.name || s.classId.slice(-6)
                        })`
                      : ''
                  }`,
                })),
              ]}
            />
          </div>
          <div className="w-56">
            <Input
              label="Filter students"
              placeholder="Search by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              variant="search"
              disabled={loadingStudents}
            />
          </div>
        </div>
      </Card>

      {/* Fees list */}
      {!selectedStudentId ? (
        <Card className="py-12 border-dashed border-2">
          <EmptyState
            icon={Search}
            title="No Student Selected"
            description="Use the dropdown above to select a student and view their payment records."
          />
        </Card>
      ) : (
        <Card padding={false}>
          {loadingFees ? (
            <div className="p-6">
              <LoadingSkeleton lines={4} />
            </div>
          ) : fees.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={ShieldAlert}
                title="No Invoices"
                description="This student has no fee invoices."
              />
            </div>
          ) : (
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
                              onClick={() => setExpandedId(isExpanded ? null : fee._id)}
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
                        <td className="px-4 py-3 text-right">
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
          )}
        </Card>
      )}

      {/* Expanded payment history */}
      {expandedId && (
        <Card className="mt-2">
          <h4 className="text-sm font-semibold text-text-secondary mb-3">Payment History</h4>
          {fees
            .find((f) => f._id === expandedId)
            ?.payments.map((p) => (
              <div key={p._id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                <span className="text-sm text-text-secondary">{new Date(p.paidAt).toLocaleDateString()}</span>
                <span className="text-sm font-medium text-text-primary">
                  {fees.find((f) => f._id === expandedId)?.currency} {p.amount.toFixed(2)}
                </span>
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
            fetch(`/api/finance/fees?studentId=${selectedStudentId}&limit=100`)
              .then((r) => r.json())
              .then((j) => { if (j.success) setFees(j.data.fees ?? []); })
              .catch(console.error);
          }}
        />
      )}
    </div>
  );
}
