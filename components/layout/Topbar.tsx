'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { Menu, User, Settings, LogOut, Sun, Moon, ChevronDown, Search } from 'lucide-react';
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
  '/analytics': 'Analytics',
  '/finance': 'Finance',
  '/report-cards': 'Report Cards',
  '/settings': 'School Settings',
  '/profile': 'Profile Settings',
  '/notifications': 'Notifications',
  '/feedback': 'Feedback',
  '/api-docs': 'API Docs',
  '/admin/schools': 'All Schools',
  '/admin/onboard': 'Onboard School',
  '/admin/feature-flags': 'Feature Flags',
  '/admin/rate-limits': 'Rate Limits',
};

const routeDescriptions: Record<string, string> = {
  '/dashboard': 'Your school at a glance',
  '/students': 'Student records and enrollment',
  '/classes': 'Class groups and form teachers',
  '/staff': 'Teachers and administrators',
  '/attendance': 'Daily registers and reports',
  '/academic': 'Subjects, timetables and grades',
  '/analytics': 'Trends across your school',
  '/finance': 'Fee structures, invoices and payments',
  '/report-cards': 'Term reports and templates',
  '/settings': 'School profile and preferences',
};

function matchRoute(pathname: string): string | null {
  return (
    Object.keys(routeTitles)
      .filter((path) => path !== '/')
      .sort((a, b) => b.length - a.length)
      .find((path) => pathname === path || pathname.startsWith(path + '/')) ?? null
  );
}

function getTitle(pathname: string): string {
  const key = matchRoute(pathname);
  if (key) return routeTitles[key];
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
  const [mounted, setMounted] = useState(false);
  const isLoading = status === 'loading';
  const isAdmin = session?.user?.role === 'ADMIN';
  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN';
  const isTeacher = session?.user?.role === 'TEACHER';

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const title = getTitle(pathname);
  const routeKey = matchRoute(pathname);
  const description = routeKey ? routeDescriptions[routeKey] : undefined;

  useEffect(() => {
    setMounted(true);
    fetchSchoolInfo().then((info) => {
      if (info) setSchool(info);
    });
  }, []);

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

  const getRoleLabel = () => {
    if (isLoading) return 'Loading...';
    if (isSuperAdmin) return 'System Admin';
    if (isAdmin) return 'School Admin';
    if (isTeacher) return 'Teacher';
    return 'User';
  };

  const getRoleStyles = () => {
    if (isLoading) return 'bg-background text-text-muted';
    if (isSuperAdmin) return 'bg-info-light text-info';
    if (isAdmin) return 'bg-primary-light text-primary';
    if (isTeacher) return 'bg-accent-light text-accent-dark';
    return 'bg-background text-text-secondary';
  };

  const userDisplayName = session?.user?.firstName
    ? `${session.user.firstName} ${session.user.lastName || ''}`.trim()
    : 'Faculty Member';

  return (
    <header className="sticky top-0 z-20 flex h-[72px] w-full shrink-0 items-center justify-between gap-4 border-b border-border bg-surface/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          className="-ml-1 rounded-xl border border-border bg-surface p-2.5 text-text-secondary transition-colors hover:bg-background hover:text-text-primary lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate font-display text-[24px] font-semibold leading-tight tracking-tight text-text-primary">
            {title}
          </h1>
          {description && (
            <p className="hidden truncate text-[11px] font-medium text-text-muted sm:block">{description}</p>
          )}
        </div>
      </div>

      <div className="hidden max-w-md flex-1 items-center md:flex">
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="search"
            placeholder="Search students, staff, classes..."
            className="w-full rounded-xl border border-border bg-background/60 py-2 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/10"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const q = (e.target as HTMLInputElement).value.trim();
                if (q) router.push(`/students?search=${encodeURIComponent(q)}`);
              }
            }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {school && (
          <div className="hidden items-center gap-2 rounded-full border border-border bg-background/60 py-1.5 pl-2.5 pr-3.5 text-xs font-semibold text-text-secondary md:flex">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-on-primary">
              {school.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="max-w-[180px] truncate">{school.name}</span>
          </div>
        )}

        <NotificationBell />

        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition-colors hover:border-border-strong hover:bg-background hover:text-text-primary"
          title={`Switch to ${mounted && theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle color theme"
        >
          {mounted && theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="relative" ref={profileMenuRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            aria-expanded={showProfileMenu}
            aria-haspopup="menu"
            className={`flex items-center gap-1.5 rounded-full border bg-surface p-1 pr-1 transition-all hover:border-primary/30 sm:pr-2 ${
              showProfileMenu ? 'border-primary/40 ring-4 ring-primary/10' : 'border-border'
            }`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-on-primary">
              {session?.user?.firstName?.[0] ?? '?'}{session?.user?.lastName?.[0] ?? ''}
            </span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-text-muted sm:block" />
          </button>

          {showProfileMenu && (
            <div
              role="menu"
              className="animate-in fade-in slide-in-from-top-3 absolute right-0 z-50 mt-3 w-72 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
            >
              <div className="border-b border-border bg-background/50 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-on-primary">
                    {session?.user?.firstName?.[0] ?? '?'}{session?.user?.lastName?.[0] ?? ''}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">{userDisplayName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-text-muted">{session?.user?.email}</p>
                  </div>
                </div>
                <span className={`mt-3 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getRoleStyles()}`}>
                  {getRoleLabel()}
                </span>
              </div>

              <div className="space-y-0.5 p-2">
                <button
                  role="menuitem"
                  onClick={() => {
                    setShowProfileMenu(false);
                    router.push('/profile');
                  }}
                  className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-text-secondary transition-colors hover:bg-background hover:text-text-primary"
                >
                  <User className="h-4 w-4 shrink-0 text-text-muted transition-colors group-hover:text-primary" />
                  <span>My profile</span>
                </button>

                {isAdmin && (
                  <button
                    role="menuitem"
                    onClick={() => {
                      setShowProfileMenu(false);
                      router.push('/settings');
                    }}
                    className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-text-secondary transition-colors hover:bg-background hover:text-text-primary"
                  >
                    <Settings className="h-4 w-4 shrink-0 text-text-muted transition-colors group-hover:text-primary" />
                    <span>School settings</span>
                  </button>
                )}
              </div>

              <div className="border-t border-border p-2">
                <button
                  role="menuitem"
                  onClick={() => signOut({ callbackUrl: '/auth/login' })}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-danger transition-colors hover:bg-danger-light"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
