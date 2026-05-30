'use client';

import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Bell, Menu } from 'lucide-react';
import { useEffect, useState } from 'react';

const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/students': 'Students',
  '/classes': 'Classes',
  '/staff': 'Staff',
  '/attendance': 'Attendance',
  '/academic': 'Academic',
  '/finance': 'Finance',
  '/report-cards': 'Report Cards',
  '/settings': 'Settings',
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

export function Topbar({ onMenuClick }: TopbarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [school, setSchool] = useState<SchoolInfo | null>(null);

  const title = getTitle(pathname);

  useEffect(() => {
    fetch('/api/school')
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setSchool(json.data.school);
      })
      .catch(() => {});
  }, []);

  return (
    <header
      className="flex items-center justify-between border-b border-border bg-surface px-6"
      style={{ height: '60px' }}
    >
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden rounded-md p-2 text-text-secondary hover:bg-background transition-colors -ml-2"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="font-display text-xl text-text-primary">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {school && (
          <div className="hidden sm:flex items-center gap-1.5 rounded-md bg-primary-light px-3 py-1.5 text-sm font-medium text-primary">
            <div className="h-2 w-2 rounded-full bg-primary" />
            {school.name}
          </div>
        )}

        <button className="relative rounded-md p-2 text-text-secondary hover:bg-background transition-colors">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger" />
        </button>

        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-primary text-sm font-medium">
          {session?.user?.firstName?.[0] ?? '?'}
        </div>
      </div>
    </header>
  );
}
