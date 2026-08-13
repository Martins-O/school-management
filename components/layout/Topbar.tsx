'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Menu, User, Settings, LogOut, Sun, Moon } from 'lucide-react';
import { NotificationBell } from '@/components/modules/notifications/NotificationBell';
import { useEffect, useState, useRef } from 'react';
import { useTheme } from 'next-themes';
import { fetchSchoolInfo, SchoolInfo } from '@/lib/school';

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
  '/notifications': 'Notifications',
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

interface TopbarProps {
  onMenuClick: () => void;
}

export function Topbar({ onMenuClick }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { theme, setTheme } = useTheme();
  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const isLoading = status === 'loading';
  const isAdmin = session?.user?.role === 'ADMIN';
  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN';
  const isTeacher = session?.user?.role === 'TEACHER';

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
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
    fetchSchoolInfo().then((info) => {
      if (info) setSchool(info);
    });
  }, []);

  // Close profile menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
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

        <NotificationBell />

        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="rounded-md p-2 text-text-secondary hover:bg-background hover:text-text-primary transition-colors"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </button>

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

