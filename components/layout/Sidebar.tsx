'use client';

import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { fetchSchoolInfo, getInitials } from '@/lib/school';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  ClipboardCheck,
  BookOpen,
  ScrollText,
  Building2,
  Banknote,
  Settings,
  LogOut,
  MessageSquarePlus,
  BarChart3,
  PlusCircle,
  Flag,
  Gauge,
  FileCode2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  adminOnly: boolean;
  superAdminOnly?: boolean;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="h-5 w-5 shrink-0" />, adminOnly: false },
  { label: 'Students', href: '/students', icon: <Users className="h-5 w-5 shrink-0" />, adminOnly: false },
  { label: 'Classes', href: '/classes', icon: <GraduationCap className="h-5 w-5 shrink-0" />, adminOnly: false },
  { label: 'Staff', href: '/staff', icon: <Building2 className="h-5 w-5 shrink-0" />, adminOnly: true },
  { label: 'Attendance', href: '/attendance', icon: <ClipboardCheck className="h-5 w-5 shrink-0" />, adminOnly: false },
  { label: 'Analytics', href: '/analytics', icon: <BarChart3 className="h-5 w-5 shrink-0" />, adminOnly: false },
  { label: 'Academic', href: '/academic', icon: <BookOpen className="h-5 w-5 shrink-0" />, adminOnly: false },
  { label: 'Finance', href: '/finance', icon: <Banknote className="h-5 w-5 shrink-0" />, adminOnly: true },
  { label: 'Report Cards', href: '/report-cards', icon: <ScrollText className="h-5 w-5 shrink-0" />, adminOnly: false },
  { label: 'All Schools', href: '/admin/schools', icon: <Building2 className="h-5 w-5 shrink-0" />, adminOnly: false, superAdminOnly: true },
  { label: 'Onboard School', href: '/admin/onboard', icon: <PlusCircle className="h-5 w-5 shrink-0" />, adminOnly: false, superAdminOnly: true },
  { label: 'Feature Flags', href: '/admin/feature-flags', icon: <Flag className="h-5 w-5 shrink-0" />, adminOnly: false, superAdminOnly: true },
  { label: 'Rate Limits', href: '/admin/rate-limits', icon: <Gauge className="h-5 w-5 shrink-0" />, adminOnly: false, superAdminOnly: true },
  { label: 'API Docs', href: '/api-docs', icon: <FileCode2 className="h-5 w-5 shrink-0" />, adminOnly: false, superAdminOnly: true },
  { label: 'Feedback', href: '/feedback', icon: <MessageSquarePlus className="h-5 w-5 shrink-0" />, adminOnly: false },
  { label: 'Settings', href: '/settings', icon: <Settings className="h-5 w-5 shrink-0" />, adminOnly: true },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const isSuperAdmin = session?.user?.role === 'SUPER_ADMIN';
  const isTeacher = session?.user?.role === 'TEACHER';
  const isLoading = status === 'loading';
  const [schoolName, setSchoolName] = useState('School');

  useEffect(() => {
    fetchSchoolInfo().then((info) => {
      if (info?.name) setSchoolName(info.name);
    });
  }, []);

  const visibleItems = isSuperAdmin
    ? navItems.filter((item) => item.superAdminOnly || !item.adminOnly)
    : navItems.filter((item) => !item.superAdminOnly && (!item.adminOnly || isAdmin));

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + '/');
  }

  const getRoleLabel = () => {
    if (isLoading) return '...';
    if (isSuperAdmin) return 'System Admin';
    if (isAdmin) return 'Admin';
    if (isTeacher) return 'Teacher';
    return 'User';
  };

  const getRoleVariant = () => {
    if (isLoading) return 'neutral';
    if (isSuperAdmin) return 'info';
    if (isAdmin) return 'info';
    if (isTeacher) return 'success';
    return 'neutral';
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-surface border-r border-border transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-2.5 px-6 border-b border-border shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-white text-sm font-bold shrink-0">
            {getInitials(schoolName)}
          </div>
          <span className="font-display text-xl truncate text-text-primary">
            {schoolName}
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {visibleItems.map((item) => {
            const active = isActive(item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors duration-100 ${
                  active
                    ? 'bg-primary-light text-primary border-l-[3px] border-primary rounded-l-none pl-[9px]'
                    : 'text-text-secondary hover:bg-background hover:text-text-primary'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="border-t border-border p-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-primary text-sm font-medium shrink-0">
              {session?.user?.firstName?.[0] ?? '?'}{session?.user?.lastName?.[0] ?? ''}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">
                {session?.user?.firstName} {session?.user?.lastName}
              </p>
              <div className="mt-0.5">
                <Badge variant={getRoleVariant()}>
                  {getRoleLabel()}
                </Badge>
              </div>
            </div>
            <button
              onClick={() => signOut()}
              className="shrink-0 rounded-md p-1.5 text-text-muted hover:bg-background hover:text-text-primary transition-colors"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
