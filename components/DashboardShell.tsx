'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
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
  Menu,
  LogOut,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
  { label: 'Students', href: '/dashboard/students', icon: <Users className="h-5 w-5" /> },
  { label: 'Classes', href: '/dashboard/classes', icon: <GraduationCap className="h-5 w-5" /> },
  { label: 'Attendance', href: '/dashboard/attendance', icon: <ClipboardCheck className="h-5 w-5" /> },
  { label: 'Academic', href: '/dashboard/academic', icon: <BookOpen className="h-5 w-5" /> },
  { label: 'Report Cards', href: '/dashboard/report-cards', icon: <ScrollText className="h-5 w-5" /> },
  { label: 'Staff', href: '/dashboard/staff', icon: <Building2 className="h-5 w-5" /> },
  { label: 'Finance', href: '/dashboard/finance', icon: <Banknote className="h-5 w-5" /> },
  { label: 'Settings', href: '/dashboard/settings', icon: <Settings className="h-5 w-5" /> },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function isActive(href: string) {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-surface border-r border-border transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex h-15 items-center gap-2 px-6 border-b border-border" style={{ height: '60px' }}>
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-white text-sm font-bold">
            E
          </div>
          <span className="font-display text-xl text-text-primary">EduCore</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-120 ${
                  active
                    ? 'bg-primary-light text-primary'
                    : 'text-text-secondary hover:bg-background hover:text-text-primary'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Bottom user area */}
        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-primary text-sm font-medium">
              {session?.user?.firstName?.[0] ?? '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">
                {session?.user?.firstName} {session?.user?.lastName}
              </p>
              <p className="text-xs text-text-muted capitalize">{session?.user?.role?.toLowerCase()}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Topbar */}
        <header
          className="flex items-center justify-between border-b border-border bg-surface px-8 lg:px-8"
          style={{ height: '60px' }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden rounded-md p-2 text-text-secondary hover:bg-background"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex-1" />

          <button
            onClick={() => signOut()}
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-text-secondary hover:bg-background transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto px-8 py-7">
          <div className="page-enter">{children}</div>
        </main>
      </div>
    </div>
  );
}
