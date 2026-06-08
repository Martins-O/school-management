'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Bell, Menu, User, Settings, LogOut, Check, Trash2 } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';

const routeTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/': 'Dashboard',
  '/students': 'Students',
  '/classes': 'Classes',
  '/staff': 'Staff',
  '/attendance': 'Attendance',
  '/academic': 'Academic',
  '/finance': 'Finance',
  '/report-cards': 'Report Cards',
  '/settings': 'School Settings',
  '/profile': 'Profile Settings',
  '/feedback': 'Feedback',
  '/feedback/new': 'Submit Feedback',
};

function getTitle(pathname: string): string {
  const match = Object.entries(routeTitles).find(([path]) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)
  );
  if (match) return match[1];
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length >= 2) {
    const parent = routeTitles[`/${segments[0]}`];
    if (parent) return parent;
  }
  return 'Dashboard';
}

interface SchoolInfo {
  name: string;
}

interface TopbarProps {
  onMenuClick: () => void;
}

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  category: 'academic' | 'finance' | 'staff' | 'attendance';
}

export function Topbar({ onMenuClick }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const isLoading = status === 'loading';
  const isAdmin = session?.user?.role === 'ADMIN';
  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN';
  const isTeacher = session?.user?.role === 'TEACHER';

  // Dropdown states
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Refs for click outside
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Mock initial notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: '1',
      title: 'Report Cards Ready',
      description: 'Term 1 academic report card template has been successfully generated and compiled.',
      time: '10 mins ago',
      read: false,
      category: 'academic',
    },
    {
      id: '2',
      title: 'Fee Invoices Dispatched',
      description: 'Term 2 outstanding invoices have been successfully batched for dispatch.',
      time: '2 hours ago',
      read: false,
      category: 'finance',
    },
    {
      id: '3',
      title: 'Staff Member Onboarded',
      description: 'A new faculty teacher profile has been registered in the database ledger.',
      time: '1 day ago',
      read: true,
      category: 'staff',
    },
    {
      id: '4',
      title: 'Attendance Alert',
      description: 'Daily attendance has been completed and verified for all primary class cohorts.',
      time: '2 days ago',
      read: true,
      category: 'attendance',
    },
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const title = getTitle(pathname);

  const getRoleLabel = () => {
    if (isLoading) return 'Loading...';
    if (isSuperAdmin) return 'System Admin';
    if (isAdmin) return 'Admin Access';
    if (isTeacher) return 'Teacher Access';
    return 'User';
  };

  const getRoleStyles = () => {
    if (isLoading) return 'bg-background text-text-muted';
    if (isSuperAdmin) return 'bg-info-light text-info';
    if (isAdmin) return 'bg-info-light text-info';
    if (isTeacher) return 'bg-success-light text-success';
    return 'bg-background text-text-secondary';
  };

  useEffect(() => {
    fetch('/api/school')
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setSchool(json.data.school);
      })
      .catch(() => {});
  }, []);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target as Node)
      ) {
        setShowNotifications(false);
      }
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Mark all notifications as read
  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Toggle notification read status
  const handleToggleRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  // Delete notification
  const handleDeleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // Clear all notifications
  const handleClearAll = () => {
    setNotifications([]);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'academic':
        return 'bg-primary-light text-primary border-primary/20';
      case 'finance':
        return 'bg-warning-light text-warning border-warning/20';
      case 'staff':
        return 'bg-info-light text-info border-info/20';
      case 'attendance':
        return 'bg-success-light text-success border-success/20';
      default:
        return 'bg-background text-text-secondary';
    }
  };

  const userDisplayName = session?.user?.firstName
    ? `${session.user.firstName} ${session.user.lastName || ''}`
    : 'Faculty Member';

  return (
    <header
      className="sticky top-0 z-20 flex w-full shrink-0 items-center justify-between border-b border-border bg-surface px-6"
      style={{ height: '60px' }}
    >
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden rounded-md p-2 text-text-secondary hover:bg-background transition-colors -ml-2"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="font-display text-xl font-bold tracking-tight text-text-primary">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {school && (
          <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-primary-light px-3.5 py-1.5 text-xs font-semibold text-primary border border-primary/10">
            <span className="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
            {school.name}
          </div>
        )}

        {/* Notifications Icon & Popover */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className={`relative rounded-full p-2 text-text-secondary hover:bg-background transition-all ${
              showNotifications ? 'bg-background text-text-primary ring-2 ring-primary/10' : ''
            }`}
            title="System alerts"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white ring-2 ring-surface">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2.5 w-80 md:w-96 rounded-xl border border-border bg-surface shadow-lg z-50 animate-in fade-in slide-in-from-top-3 duration-200">
              <div className="flex items-center justify-between border-b border-border p-4">
                <div>
                  <h3 className="font-bold text-text-primary text-sm flex items-center gap-2">
                    System Announcements
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-extrabold text-danger">
                        {unreadCount} New
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-text-muted mt-0.5">Real-time school operations ledger alerts.</p>
                </div>
                {notifications.length > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs font-semibold text-primary hover:text-primary-dark transition-colors"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-[360px] overflow-y-auto divide-y divide-border">
                {notifications.length > 0 ? (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleToggleRead(item.id)}
                      className={`flex gap-3 p-4 cursor-pointer hover:bg-background/50 transition-colors group relative ${
                        !item.read ? 'bg-primary-light/10' : ''
                      }`}
                    >
                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold shrink-0 uppercase ${getCategoryColor(
                            item.category
                          )}`}
                        >
                          {item.category[0]}
                        </div>
                        {!item.read && (
                          <div className="h-2.5 w-2.5 rounded-full bg-primary mt-2 ring-2 ring-surface" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 pr-4">
                        <div className="flex justify-between items-start gap-1">
                          <p className={`text-xs font-bold truncate ${!item.read ? 'text-text-primary' : 'text-text-secondary'}`}>
                            {item.title}
                          </p>
                          <span className="text-[10px] text-text-muted shrink-0">{item.time}</span>
                        </div>
                        <p className="text-[11px] text-text-muted leading-relaxed mt-1">
                          {item.description}
                        </p>
                      </div>

                      <button
                        onClick={(e) => handleDeleteNotification(item.id, e)}
                        className="absolute right-3 top-4 text-text-muted hover:text-danger opacity-0 group-hover:opacity-100 transition-all p-1 rounded hover:bg-danger-light"
                        title="Dismiss announcement"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-light text-success mb-3">
                      <Check className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-bold text-text-primary">System Feed Fully Read</p>
                    <p className="text-[11px] text-text-muted mt-1 max-w-[200px]">
                      All administrative log notices have been cleared and acknowledged.
                    </p>
                  </div>
                )}
              </div>

              {notifications.length > 0 && (
                <div className="flex justify-between items-center border-t border-border p-3 bg-background/30 rounded-b-xl">
                  <button
                    onClick={handleClearAll}
                    className="text-xs font-medium text-text-muted hover:text-danger transition-colors flex items-center gap-1.5 px-2 py-1 rounded hover:bg-danger-light/30"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear all notices
                  </button>
                  <span className="text-[10px] text-text-muted italic">Synced with live ledger</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile Avatar & Interactive Dropdown */}
        <div className="relative" ref={profileMenuRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className={`flex items-center gap-2 rounded-full p-0.5 hover:ring-2 hover:ring-primary/20 transition-all ${
              showProfileMenu ? 'ring-2 ring-primary/30' : ''
            }`}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white text-xs font-bold shadow-sm">
              {session?.user?.firstName?.[0] ?? '?'}{session?.user?.lastName?.[0] ?? ''}
            </div>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2.5 w-64 rounded-xl border border-border bg-surface shadow-lg z-50 animate-in fade-in slide-in-from-top-3 duration-200">
              {/* Header profile info banner */}
              <div className="p-4 border-b border-border bg-background/20 rounded-t-xl">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light text-primary text-sm font-extrabold shrink-0 border border-primary/10">
                    {session?.user?.firstName?.[0] ?? '?'}{session?.user?.lastName?.[0] ?? ''}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-text-primary truncate">{userDisplayName}</p>
                    <p className="text-[10px] text-text-muted truncate mt-0.5">{session?.user?.email}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-1">
                  <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[9px] font-bold ${getRoleStyles()}`}>
                    {getRoleLabel()}
                  </span>
                </div>
              </div>

              {/* Menu items */}
              <div className="p-1.5 space-y-0.5">
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    router.push('/profile');
                  }}
                  className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium text-text-secondary hover:bg-background hover:text-text-primary transition-all group"
                >
                  <User className="h-4 w-4 text-text-muted group-hover:text-primary transition-colors shrink-0" />
                  <span>My Profile settings</span>
                </button>

                {isAdmin && (
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      router.push('/settings');
                    }}
                    className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium text-text-secondary hover:bg-background hover:text-text-primary transition-all group"
                  >
                    <Settings className="h-4 w-4 text-text-muted group-hover:text-primary transition-colors shrink-0" />
                    <span>School settings</span>
                  </button>
                )}
              </div>

              {/* Logout Footer section */}
              <div className="p-1.5 border-t border-border bg-background/10 rounded-b-xl">
                <button
                  onClick={() => signOut({ callbackUrl: '/auth/login' })}
                  className="w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium text-danger hover:bg-danger-light/50 transition-all group"
                >
                  <LogOut className="h-4 w-4 text-danger/80 group-hover:text-danger transition-colors shrink-0" />
                  <span>Sign out of session</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

