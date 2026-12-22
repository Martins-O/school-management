'use client';

import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { useRouter } from 'next/navigation';

export function NotificationBell() {
  const { unreadCount, notifications, markAsRead, markSingleAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function handleNotificationClick(id: string) {
    markSingleAsRead(id);
  }

  function handleViewAll() {
    setOpen(false);
    router.push('/notifications');
  }

  function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border bg-surface transition-colors hover:border-border-strong hover:bg-background ${
          open ? 'border-primary/40 text-primary ring-4 ring-primary/10' : 'border-border text-text-secondary'
        }`}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold leading-none text-white ring-2 ring-surface">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-in fade-in slide-in-from-top-3 absolute right-0 z-50 mt-3 w-[320px] overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
            <h3 className="font-display text-lg font-semibold text-text-primary">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={() => markAsRead()}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary transition-colors hover:text-primary-dark"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-10 text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-background text-text-muted">
                  <Bell className="h-5 w-5" />
                </div>
                <p className="text-sm text-text-secondary">No notifications yet</p>
              </div>
            ) : (
              notifications.slice(0, 8).map((n) => (
                <button
                  key={n._id}
                  onClick={() => handleNotificationClick(n._id)}
                  className={`w-full border-b border-border/60 px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-background ${
                    !n.isRead ? 'bg-primary-light/40' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-primary'}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text-primary">{n.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-text-secondary">{n.message}</p>
                      <p className="mt-1 text-[10px] text-text-muted">{timeAgo(n.createdAt)}</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-border p-2">
            <button
              onClick={handleViewAll}
              className="w-full rounded-xl py-2 text-center text-xs font-semibold text-primary transition-colors hover:bg-primary-light"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
