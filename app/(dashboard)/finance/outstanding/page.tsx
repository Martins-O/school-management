'use client';

import { ShieldAlert } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useSession } from 'next-auth/react';
import { OutstandingTable } from '@/components/modules/finance/OutstandingTable';

export default function OutstandingPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access Restricted"
        description="Finance management is available to administrators only."
      />
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="pb-6 border-b border-border/80">
        <h1
          className="text-3xl font-extrabold text-text-primary tracking-tight"
          style={{ fontFamily: 'var(--font-dm-serif-display)' }}
        >
          Outstanding Balances
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Search, filter, and review student balances. Open a student ledger to record payments.
        </p>
      </div>

      <OutstandingTable />
    </div>
  );
}
