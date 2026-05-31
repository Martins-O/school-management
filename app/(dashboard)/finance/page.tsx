'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Banknote, Landmark, AlertTriangle, Clock, ShieldAlert } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { RecordPaymentModal } from '@/components/modules/finance/RecordPaymentModal';

interface OutstandingItem {
  _id: string;
  studentId: string;
  studentName: string;
  className: string;
  description: string;
  amount: number;
  dueDate: string;
  status: string;
  currency: string;
  totalPaid: number;
}

interface OverviewData {
  totalInvoiced: number;
  totalCollected: number;
  outstandingAmount: number;
  overdueCount: number;
  currency: string;
  recentOutstanding: OutstandingItem[];
}

export default function FinanceOverviewPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [payModal, setPayModal] = useState<{
    feeId: string;
    description: string;
    remaining: number;
    currency: string;
  } | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    fetch('/api/finance/overview')
      .then((r) => r.json())
      .then((j) => {
        if (j.success) setData(j.data);
        else setError(j.error || 'Failed to load');
      })
      .catch(() => setError('Failed to load'))
      .finally(() => setLoading(false));
  }, [isAdmin]);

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
        <h1 className="font-heading text-2xl font-bold text-text-primary mb-6">Finance Overview</h1>
        <LoadingSkeleton lines={6} />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <h1 className="font-heading text-2xl font-bold text-text-primary mb-6">Finance Overview</h1>
        {error && (
          <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
        )}
        <EmptyState
          icon={AlertTriangle}
          title="No Data"
          description="Could not load finance overview."
        />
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

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (item: OutstandingItem) => (
        <span className="font-medium text-text-primary">{item.studentName}</span>
      ),
    },
    {
      key: 'class',
      header: 'Class',
      render: (item: OutstandingItem) => <span className="text-text-secondary">{item.className}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (item: OutstandingItem) => <span className="text-text-secondary">{item.description}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (item: OutstandingItem) => (
        <span className="text-text-secondary">{data.currency} {item.amount.toFixed(2)}</span>
      ),
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (item: OutstandingItem) => (
        <span className="text-text-secondary">{new Date(item.dueDate).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item: OutstandingItem) => statusBadge(item.status),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (item: OutstandingItem) => (
        <Button
          variant="primary"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            const remaining = item.amount - item.totalPaid;
            setPayModal({
              feeId: item._id,
              description: item.description,
              remaining,
              currency: data.currency,
            });
          }}
        >
          Record Payment
        </Button>
      ),
    },
  ];

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-text-primary mb-6">Finance Overview</h1>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light">
              <Banknote className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-text-muted">Total Invoiced</p>
              <p className="text-xl font-bold text-text-primary">
                {data.currency} {data.totalInvoiced.toFixed(2)}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-light">
              <Landmark className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-sm text-text-muted">Total Collected</p>
              <p className="text-xl font-bold text-text-primary">
                {data.currency} {data.totalCollected.toFixed(2)}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-warning-light">
              <AlertTriangle className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-sm text-text-muted">Outstanding</p>
              <p className="text-xl font-bold text-text-primary">
                {data.currency} {data.outstandingAmount.toFixed(2)}
              </p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-light">
              <Clock className="h-6 w-6 text-danger" />
            </div>
            <div>
              <p className="text-sm text-text-muted">Overdue</p>
              <p className="text-xl font-bold text-text-primary">{data.overdueCount}</p>
            </div>
          </div>
        </Card>
      </div>

      <h2 className="font-heading text-lg font-semibold text-text-primary mb-4">Outstanding Fees</h2>
      <Table
        columns={columns}
        data={data.recentOutstanding}
        loading={false}
        emptyMessage="No outstanding fees."
      />

      {payModal && (
        <RecordPaymentModal
          feeId={payModal.feeId}
          feeDescription={payModal.description}
          remainingBalance={payModal.remaining}
          currency={payModal.currency}
          onClose={() => setPayModal(null)}
          onSuccess={() => {
            setPayModal(null);
            fetch('/api/finance/overview')
              .then((r) => r.json())
              .then((j) => { if (j.success) setData(j.data); })
              .catch(() => {});
          }}
        />
      )}
    </div>
  );
}
