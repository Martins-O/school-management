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
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Header */}
      <div className="pb-6 border-b border-border/80">
        <h1
          className="text-3xl font-extrabold text-text-primary tracking-tight"
          style={{ fontFamily: 'var(--font-dm-serif-display)' }}
        >
          Financial Overview Ledger
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Monitor tuition collections, pending balance invoices, and record partial/full payments.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {/* Dynamic stats cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Invoiced */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-primary/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Total Invoiced</span>
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Banknote className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black text-text-primary tracking-tight font-mono">
              {data.currency} {data.totalInvoiced.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary" /> Term billing cycles
            </p>
          </div>
        </div>

        {/* Total Collected */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-success/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-success/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Total Collected</span>
            <div className="p-2.5 rounded-xl bg-success/10 text-success">
              <Landmark className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black text-text-primary tracking-tight font-mono">
              {data.currency} {data.totalCollected.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-success" /> Received tuition payouts
            </p>
          </div>
        </div>

        {/* Outstanding */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-warning/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-warning/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Outstanding</span>
            <div className="p-2.5 rounded-xl bg-warning/10 text-warning">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black text-text-primary tracking-tight font-mono">
              {data.currency} {data.outstandingAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-warning" /> Pending balance collection
            </p>
          </div>
        </div>

        {/* Overdue */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-danger/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-danger/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Overdue Accounts</span>
            <div className="p-2.5 rounded-xl bg-danger/10 text-danger">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-black text-text-primary tracking-tight font-mono">
              {data.overdueCount}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-danger animate-pulse" /> Past due invoices
            </p>
          </div>
        </div>
      </div>

      {/* Outstanding list Table */}
      <div className="space-y-4">
        <div className="pb-2 border-b border-border/40">
          <h2 className="text-lg font-bold text-text-primary uppercase tracking-wider">
            Outstanding Tuition & Fees
          </h2>
        </div>
        
        <div className="bg-white border border-border/80 rounded-2xl shadow-xs overflow-hidden">
          <Table
            columns={columns}
            data={data.recentOutstanding}
            loading={false}
            emptyMessage="No outstanding student fees."
          />
        </div>
      </div>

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
