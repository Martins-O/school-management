'use client';

import Link from 'next/link';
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
  X,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  adminOnly: boolean;
  superAdminOnly?: boolean;
  section: 'workspace' | 'administration' | 'system';
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, section: 'workspace' },
  { label: 'Students', href: '/students', icon: <Users className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, section: 'workspace' },
  { label: 'Classes', href: '/classes', icon: <GraduationCap className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, section: 'workspace' },
  { label: 'Staff', href: '/staff', icon: <Building2 className="h-[18px] w-[18px] shrink-0" />, adminOnly: true, section: 'workspace' },
  { label: 'Attendance', href: '/attendance', icon: <ClipboardCheck className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, section: 'workspace' },
  { label: 'Academic', href: '/academic', icon: <BookOpen className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, section: 'workspace' },
  { label: 'Report Cards', href: '/report-cards', icon: <ScrollText className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, section: 'workspace' },
  { label: 'Analytics', href: '/analytics', icon: <BarChart3 className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, section: 'workspace' },
  { label: 'Finance', href: '/finance', icon: <Banknote className="h-[18px] w-[18px] shrink-0" />, adminOnly: true, section: 'workspace' },
  { label: 'Settings', href: '/settings', icon: <Settings className="h-[18px] w-[18px] shrink-0" />, adminOnly: true, section: 'administration' },
  { label: 'Feedback', href: '/feedback', icon: <MessageSquarePlus className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, section: 'administration' },
  { label: 'All Schools', href: '/admin/schools', icon: <Building2 className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, superAdminOnly: true, section: 'system' },
  { label: 'Onboard School', href: '/admin/onboard', icon: <PlusCircle className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, superAdminOnly: true, section: 'system' },
  { label: 'Feature Flags', href: '/admin/feature-flags', icon: <Flag className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, superAdminOnly: true, section: 'system' },
  { label: 'Rate Limits', href: '/admin/rate-limits', icon: <Gauge className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, superAdminOnly: true, section: 'system' },
  { label: 'API Docs', href: '/api-docs', icon: <FileCode2 className="h-[18px] w-[18px] shrink-0" />, adminOnly: false, superAdminOnly: true, section: 'system' },
];

const sectionLabels: Record<NavItem['section'], string> = {
  workspace: 'Workspace',
  administration: 'Administration',
  system: 'System',
};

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

  const sections = (['workspace', 'administration', 'system'] as const)
    .map((section) => ({
      section,
      items: visibleItems.filter((item) => item.section === section),
    }))
    .filter((group) => group.items.length > 0);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(href + '/');
  }

  const getRoleLabel = () => {
    if (isLoading) return '...';
    if (isSuperAdmin) return 'System Admin';
    if (isAdmin) return 'School Admin';
    if (isTeacher) return 'Teacher';
    return 'User';
  };

  const getRoleClasses = () => {
    if (isSuperAdmin) return 'bg-info/15 text-info';
    if (isAdmin) return 'bg-primary/15 text-primary';
    if (isTeacher) return 'bg-accent/20 text-accent';
    return 'bg-white/10 text-white/70';
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-ink/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] shrink-0 flex-col border-r border-white/5 bg-ink text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[72px] shrink-0 items-center gap-3 border-b border-white/[0.07] px-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-sm font-semibold text-primary ring-1 ring-inset ring-white/10">
            {getInitials(schoolName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{schoolName}</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/40">EDUControl workspace</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/50 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Top-of-sidebar user profile (Figma) */}
        <div className="shrink-0 border-b border-white/[0.07] p-3">
          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.04] p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
              {session?.user?.firstName?.[0] ?? '?'}{session?.user?.lastName?.[0] ?? ''}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">
                {session?.user?.firstName} {session?.user?.lastName}
              </p>
              <span className={`mt-1 inline-flex rounded-md px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${getRoleClasses()}`}>
                {getRoleLabel()}
              </span>
            </div>
            <button
              onClick={() => signOut()}
              className="shrink-0 rounded-lg p-2 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {sections.map(({ section, items }) => (
            <div key={section}>
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                {sectionLabels[section]}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                        active
                          ? 'bg-white/[0.09] text-white shadow-sm'
                          : 'text-white/60 hover:bg-white/[0.05] hover:text-white'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" />
                      )}
                      <span className={active ? 'text-primary' : 'text-white/50 group-hover:text-white/80'}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

      </aside>
    </>
  );
}
