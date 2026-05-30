'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Users,
  Building2,
  ClipboardCheck,
  Banknote,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';

interface DashboardStats {
  totalStudents: number;
  totalStaff: number;
  attendanceToday: number;
  attendanceTotal: number;
  outstandingFees: number;
  currency: string;
  recentAttendance: { name: string; status: string; date: string }[];
  upcomingTimetable: { day: string; time: string; subject: string; class: string }[];
}

function StatCardSkeleton() {
  return (
    <div className="rounded-lg border border-border bg-surface p-6">
      <div className="flex items-center gap-4">
        <div className="skeleton h-10 w-10 rounded-lg" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-20" />
          <div className="skeleton h-8 w-28" />
        </div>
      </div>
    </div>
  );
}

function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-5 w-full" style={{ width: `${70 + Math.random() * 30}%` }} />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const res = await fetch('/api/dashboard');
        const json = await res.json();
        if (json.success) {
          setStats(json.data);
        }
      } catch {
        // dashboard data will show zeros
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  const attendanceRate =
    stats && stats.attendanceTotal > 0
      ? Math.round((stats.attendanceToday / stats.attendanceTotal) * 100)
      : 0;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <div className="rounded-lg border border-border bg-surface p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-light text-primary">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider">Total Students</p>
                  <div className="flex items-baseline gap-2">
                    <p className="font-display text-2xl text-text-primary">{stats?.totalStudents ?? 0}</p>
                    <span className="flex items-center text-xs text-success">
                      <TrendingUp className="h-3 w-3 mr-0.5" /> 12%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info-light text-info">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider">
                    {isAdmin ? 'Total Staff' : 'Staff'}
                  </p>
                  <div className="flex items-baseline gap-2">
                    <p className="font-display text-2xl text-text-primary">{stats?.totalStaff ?? 0}</p>
                    <span className="flex items-center text-xs text-success">
                      <TrendingUp className="h-3 w-3 mr-0.5" /> 4%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success-light text-success">
                  <ClipboardCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider">Attendance Today</p>
                  <div className="flex items-baseline gap-2">
                    <p className="font-display text-2xl text-text-primary">{attendanceRate}%</p>
                    <span className="flex items-center text-xs text-success">
                      <TrendingUp className="h-3 w-3 mr-0.5" /> 3%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning-light text-warning">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider">Outstanding Fees</p>
                  <div className="flex items-baseline gap-2">
                    <p className="font-display text-2xl text-text-primary">
                      {stats?.currency ?? ''} {stats?.outstandingFees?.toFixed(2) ?? '0.00'}
                    </p>
                    <span className="flex items-center text-xs text-danger">
                      <TrendingDown className="h-3 w-3 mr-0.5" /> 8%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-lg border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-text-primary mb-4">Recent Attendance</h2>
          {loading ? (
            <TableSkeleton rows={5} />
          ) : !stats?.recentAttendance || stats.recentAttendance.length === 0 ? (
            <p className="text-sm text-text-muted py-6 text-center">No attendance records today.</p>
          ) : (
            <div className="space-y-3">
              {stats.recentAttendance.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                  <span className="text-sm text-text-primary">{item.name}</span>
                  <span className="text-xs text-text-muted">{item.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-text-primary mb-4">Upcoming Timetable</h2>
          {loading ? (
            <TableSkeleton rows={5} />
          ) : !stats?.upcomingTimetable || stats.upcomingTimetable.length === 0 ? (
            <p className="text-sm text-text-muted py-6 text-center">No upcoming classes.</p>
          ) : (
            <div className="space-y-3">
              {stats.upcomingTimetable.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                  <div>
                    <span className="text-sm text-text-primary">{item.subject}</span>
                    <span className="text-xs text-text-muted ml-2">{item.class}</span>
                  </div>
                  <span className="text-xs text-text-muted">{item.day} {item.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
