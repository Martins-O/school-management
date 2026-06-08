'use client';

import { useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MessageSquarePlus, ArrowUpRight, Building2, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Pagination } from '@/components/ui/Pagination';
import { useFeedback } from '@/hooks/useFeedback';
import type { FeedbackCategory, FeedbackStatus } from '@/types/feedback';

const categoryLabels: Record<FeedbackCategory, string> = {
  BUG: 'Bug Report',
  FEATURE_REQUEST: 'Feature Request',
  IMPROVEMENT: 'Improvement',
  OTHER: 'Other',
};

const categoryVariants: Record<FeedbackCategory, 'danger' | 'info' | 'warning' | 'neutral'> = {
  BUG: 'danger',
  FEATURE_REQUEST: 'info',
  IMPROVEMENT: 'warning',
  OTHER: 'neutral',
};

const statusVariants: Record<FeedbackStatus, 'neutral' | 'warning' | 'success'> = {
  NEW: 'neutral',
  IN_PROGRESS: 'warning',
  RESOLVED: 'success',
};

const statusLabels: Record<FeedbackStatus, string> = {
  NEW: 'New',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
};

export default function FeedbackListPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN';

  const category = searchParams.get('category') ?? '';
  const status = searchParams.get('status') ?? '';
  const page = searchParams.get('page') ?? '1';

  const params: Record<string, string | undefined> = {
    page,
    limit: '20',
  };
  if (category) params.category = category;
  if (status) params.status = status;

  const { feedbacks, pagination, loading, refetch } = useFeedback(params);

  const setFilter = useCallback(
    (key: string, value: string) => {
      const sp = new URLSearchParams(searchParams.toString());
      if (value) {
        sp.set(key, value);
      } else {
        sp.delete(key);
      }
      sp.set('page', '1');
      router.push(`/feedback?${sp.toString()}`);
    },
    [router, searchParams]
  );

  const setPage = useCallback(
    (p: number) => {
      const sp = new URLSearchParams(searchParams.toString());
      sp.set('page', String(p));
      router.push(`/feedback?${sp.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <PageHeader
        title="Feedback"
        subtitle={isSuperAdmin ? 'View all system feedback across schools' : 'Submit and track your feedback'}
        actions={
          !isSuperAdmin && (
            <Button onClick={() => router.push('/feedback/new')}>
              <MessageSquarePlus className="h-4 w-4" />
              Submit Feedback
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-4">
        <div className="w-44">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setFilter('category', e.target.value)}
            placeholder
            placeholderText="All Categories"
            options={[
              { value: 'BUG', label: 'Bug Report' },
              { value: 'FEATURE_REQUEST', label: 'Feature Request' },
              { value: 'IMPROVEMENT', label: 'Improvement' },
              { value: 'OTHER', label: 'Other' },
            ]}
          />
        </div>
        <div className="w-44">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setFilter('status', e.target.value)}
            placeholder
            placeholderText="All Statuses"
            options={[
              { value: 'NEW', label: 'New' },
              { value: 'IN_PROGRESS', label: 'In Progress' },
              { value: 'RESOLVED', label: 'Resolved' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : feedbacks.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No feedback yet"
          description={isSuperAdmin ? 'No feedback has been submitted by any school.' : "You haven't submitted any feedback yet."}
          action={
            !isSuperAdmin
              ? { label: 'Submit Feedback', onClick: () => router.push('/feedback/new') }
              : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-background/50">
                {isSuperAdmin && (
                  <th className="px-4 py-3 text-left font-medium text-text-secondary">School</th>
                )}
                <th className="px-4 py-3 text-left font-medium text-text-secondary">Subject</th>
                <th className="px-4 py-3 text-left font-medium text-text-secondary">Category</th>
                <th className="px-4 py-3 text-left font-medium text-text-secondary">Status</th>
                <th className="px-4 py-3 text-left font-medium text-text-secondary">From</th>
                <th className="px-4 py-3 text-left font-medium text-text-secondary">Date</th>
                <th className="px-4 py-3 text-right font-medium text-text-secondary" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {feedbacks.map((f) => (
                <tr
                  key={f._id}
                  onClick={() => router.push(`/feedback/${f._id}`)}
                  className="hover:bg-background/50 cursor-pointer transition-colors"
                >
                  {isSuperAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-text-muted shrink-0" />
                        <span className="text-text-primary">
                          {(f as unknown as Record<string, unknown>).school
                            ? ((f as unknown as Record<string, { name: string }>).school?.name ?? 'Unknown')
                            : 'Unknown'}
                        </span>
                      </div>
                    </td>
                  )}
                  <td className="px-4 py-3 font-medium text-text-primary max-w-xs truncate">
                    {f.subject}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={categoryVariants[f.category as FeedbackCategory]}>
                      {categoryLabels[f.category as FeedbackCategory]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariants[f.status as FeedbackStatus]}>
                      {statusLabels[f.status as FeedbackStatus]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {f.userName}
                  </td>
                  <td className="px-4 py-3 text-text-muted whitespace-nowrap">
                    {new Date(f.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ArrowUpRight className="h-4 w-4 text-text-muted inline" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <Pagination
          page={pagination.page}
          pageSize={pagination.limit}
          total={pagination.total}
          onChange={setPage}
        />
      )}
    </div>
  );
}
