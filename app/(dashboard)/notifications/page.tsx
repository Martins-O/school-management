'use client';

import { useNotifications } from '@/hooks/useNotifications';
import { Bell, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

const typeColors: Record<string, string> = {
  CLASS_REMINDER: 'bg-emerald-100 text-emerald-700',
  FEE_OVERDUE: 'bg-red-100 text-red-700',
  FEE_REMINDER: 'bg-amber-100 text-amber-700',
  PAYMENT_RECEIVED: 'bg-green-100 text-green-700',
  STUDENT_ENROLLED: 'bg-blue-100 text-blue-700',
  STUDENT_WITHDRAWN: 'bg-orange-100 text-orange-700',
  STAFF_CREATED: 'bg-purple-100 text-purple-700',
  GRADE_ENTERED: 'bg-indigo-100 text-indigo-700',
  LOW_ATTENDANCE: 'bg-red-100 text-red-700',
  WELCOME: 'bg-teal-100 text-teal-700',
  PASSWORD_RESET: 'bg-yellow-100 text-yellow-700',
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} minutes ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hours ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} days ago`;
  return new Date(dateStr).toLocaleDateString();
}

function formatType(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
}

export default function NotificationsPage() {
  const { notifications, loading, unreadCount, pagination, fetchNotifications, markAsRead } = useNotifications();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center justify-between pb-6 border-b border-border/80">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">Notifications</h1>
          <p className="text-sm text-text-secondary mt-1">
            {unreadCount > 0
              ? `You have ${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}`
              : 'No unread notifications'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={() => markAsRead()} className="flex items-center gap-2">
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description="You're all caught up! Notifications will appear here when something needs your attention."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all ${
                !n.isRead ? 'ring-2 ring-primary/10 border-primary/20' : ''
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${typeColors[n.type] ?? 'bg-gray-100 text-gray-600'}`}>
                  {formatType(n.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-text-primary">{n.title}</h3>
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                    )}
                  </div>
                  <p className="text-sm text-text-secondary mt-1">{n.message}</p>
                  <p className="text-[11px] text-text-muted mt-2">{timeAgo(n.createdAt)}</p>
                </div>
              </div>
            </div>
          ))}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-xs text-text-muted">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => fetchNotifications(pagination.page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => fetchNotifications(pagination.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
