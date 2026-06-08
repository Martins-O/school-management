'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, Building2, Mail, CheckCircle, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { useToast } from '@/components/ui/Toast';
import { PageHeader } from '@/components/ui/PageHeader';
import type { IFeedback, FeedbackCategory, FeedbackStatus } from '@/types/feedback';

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

export default function FeedbackDetailPage() {
  const { data: session } = useSession();
  const params = useParams();
  const router = useRouter();
  const toast = useToast();

  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN';

  const [feedback, setFeedback] = useState<(IFeedback & { school?: { name: string; contactEmail: string } }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const [newStatus, setNewStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');

  useEffect(() => {
    const fetchFeedback = async () => {
      try {
        const res = await fetch(`/api/feedback/${params.id}`);
        const json = await res.json();
        if (json.success) {
          setFeedback(json.data);
          setNewStatus(json.data.status);
          setAdminNote(json.data.adminNote ?? '');
        } else {
          router.push('/feedback');
        }
      } catch {
        router.push('/feedback');
      } finally {
        setLoading(false);
      }
    };
    fetchFeedback();
  }, [params.id, router]);

  const handleUpdate = async () => {
    if (!feedback) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/feedback/${feedback._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus !== feedback.status ? newStatus : undefined,
          adminNote: adminNote !== (feedback.adminNote ?? '') ? adminNote : undefined,
        }),
      });

      const json = await res.json();
      if (!json.success) {
        toast.error(json.error ?? 'Failed to update');
        return;
      }

      toast.success('Feedback updated');
      setFeedback((prev) =>
        prev
          ? {
              ...prev,
              status: newStatus as FeedbackStatus,
              adminNote,
              resolvedAt:
                newStatus === 'RESOLVED'
                  ? new Date().toISOString()
                  : newStatus !== 'RESOLVED'
                    ? undefined
                    : prev.resolvedAt,
            }
          : prev
      );
    } catch {
      toast.error('Failed to update');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!feedback || !confirm('Delete this feedback?')) return;
    try {
      const res = await fetch(`/api/feedback/${feedback._id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) {
        toast.error(json.error ?? 'Failed to delete');
        return;
      }
      toast.success('Feedback deleted');
      router.push('/feedback');
    } catch {
      toast.error('Failed to delete');
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl space-y-6">
        <LoadingSkeleton lines={8} />
      </div>
    );
  }

  if (!feedback) {
    return null;
  }

  const hasChanges =
    newStatus !== feedback.status || adminNote !== (feedback.adminNote ?? '');

  return (
    <div className="max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <PageHeader
        title="Feedback Detail"
        actions={
          <Button variant="ghost" onClick={() => router.push('/feedback')}>
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
      />

      <div className="rounded-lg border border-border p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant={categoryVariants[feedback.category as FeedbackCategory]}>
                {categoryLabels[feedback.category as FeedbackCategory]}
              </Badge>
              <Badge variant={statusVariants[feedback.status as FeedbackStatus]}>
                {statusLabels[feedback.status as FeedbackStatus]}
              </Badge>
            </div>
            <h2 className="text-xl font-bold text-text-primary">{feedback.subject}</h2>
          </div>
        </div>

        <div className="rounded-md bg-background p-4">
          <p className="text-sm text-text-primary whitespace-pre-wrap">{feedback.message}</p>
        </div>

        <div className="flex flex-wrap gap-4 text-sm text-text-secondary border-t border-border pt-4">
          <div className="flex items-center gap-1.5">
            <span className="font-medium">Submitted by:</span>
            {feedback.userName}
          </div>
          <div className="flex items-center gap-1.5">
            <Mail className="h-4 w-4 text-text-muted" />
            {feedback.userEmail}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-medium">Date:</span>
            {new Date(feedback.createdAt).toLocaleString()}
          </div>
          {feedback.resolvedAt && (
            <div className="flex items-center gap-1.5">
              <CheckCircle className="h-4 w-4 text-success" />
              <span className="font-medium">Resolved:</span>
              {new Date(feedback.resolvedAt).toLocaleString()}
            </div>
          )}
        </div>

        {isSuperAdmin && feedback.school && (
          <div className="rounded-md bg-background p-4 space-y-2 border border-border">
            <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              School Information
            </h3>
            <p className="text-sm text-text-secondary">Name: {feedback.school.name}</p>
            <p className="text-sm text-text-secondary">Contact: {feedback.school.contactEmail}</p>
          </div>
        )}
      </div>

      {isSuperAdmin && (
        <div className="rounded-lg border border-border p-6 space-y-6">
          <h3 className="font-semibold text-text-primary">Manage Feedback</h3>

          <div className="w-48">
            <Select
              label="Status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              options={[
                { value: 'NEW', label: 'New' },
                { value: 'IN_PROGRESS', label: 'In Progress' },
                { value: 'RESOLVED', label: 'Resolved' },
              ]}
            />
          </div>

          <Textarea
            label="Admin Note"
            placeholder="Add a note or reply..."
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            rows={3}
          />

          <div className="flex justify-between">
            <Button variant="danger" onClick={handleDelete} disabled={updating}>
              Delete
            </Button>
            <Button onClick={handleUpdate} disabled={!hasChanges || updating}>
              {updating ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
