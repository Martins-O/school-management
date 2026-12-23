'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Banknote, Landmark, AlertTriangle, Clock, ShieldAlert, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { RecordPaymentModal } from '@/components/modules/finance/RecordPaymentModal';
import { OutstandingTable, OutstandingSummary } from '@/components/modules/finance/OutstandingTable';
import { useFinance } from '@/hooks/useFinance';

export default function FinanceOverviewPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const router = useRouter();
  const { overview, loading: overviewLoading, error: overviewError } = useFinance();

  const [payModal, setPayModal] = useState<{
    feeId: string;
    description: string;
    remaining: number;
    currency: string;
  } | null>(null);
  const [tableKey, setTableKey] = useState(0);

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access Restricted"
        description="Finance management is available to administrators only."
      />
    );
  }

  const data = overview;
  const currency = data?.currency ?? 'NGN';

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="pb-6 border-b border-border/80 flex items-start justify-between">
        <div>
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
        <Button variant="primary" onClick={() => router.push('/finance/payments/new')}>
          <Plus className="h-4 w-4" /> Record Payment
        </Button>
      </div>

      {overviewError && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {overviewError}
        </div>
      )}

      {/* Stats cards */}
      {overviewLoading ? (
        <LoadingSkeleton lines={4} />
      ) : data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="relative overflow-hidden bg-surface border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-primary/30 group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Total Invoiced</span>
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary"><Banknote className="h-5 w-5" /></div>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-black text-text-primary tracking-tight font-mono">
                {currency} {data.totalInvoiced.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-primary" /> Term billing cycles
              </p>
            </div>
          </div>

          <div className="relative overflow-hidden bg-surface border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-success/30 group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-success/5 rounded-bl-full pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Total Collected</span>
              <div className="p-2.5 rounded-xl bg-success/10 text-success"><Landmark className="h-5 w-5" /></div>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-black text-text-primary tracking-tight font-mono">
                {currency} {data.totalCollected.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success" /> Received tuition payouts
              </p>
            </div>
          </div>

          <div className="relative overflow-hidden bg-surface border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-warning/30 group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-warning/5 rounded-bl-full pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Outstanding</span>
              <div className="p-2.5 rounded-xl bg-warning/10 text-warning"><AlertTriangle className="h-5 w-5" /></div>
            </div>
            <div className="mt-4">
              <h3 className="text-2xl font-black text-text-primary tracking-tight font-mono">
                {currency} {data.outstandingAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
              <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-warning" /> Pending balance collection
              </p>
            </div>
          </div>

          <div className="relative overflow-hidden bg-surface border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-danger/30 group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-danger/5 rounded-bl-full pointer-events-none" />
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Overdue Accounts</span>
              <div className="p-2.5 rounded-xl bg-danger/10 text-danger"><Clock className="h-5 w-5" /></div>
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
      ) : null}

      {/* Outstanding table */}
      <div className="space-y-4">
        <div className="pb-2 border-b border-border/40">
          <h2 className="text-lg font-bold text-text-primary uppercase tracking-wider">
            Outstanding Tuition &amp; Fees
          </h2>
        </div>
        <OutstandingTable
          key={tableKey}
          onRecordPayment={(item: OutstandingSummary) =>
            setPayModal({
              feeId: item.feeId,
              description: `${item.firstName} ${item.lastName} - Outstanding`,
              remaining: item.balance,
              currency,
            })
          }
        />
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
            setTableKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
