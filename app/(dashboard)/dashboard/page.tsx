'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Users,
  Building2,
  ClipboardCheck,
  Banknote,
  TrendingUp,
  TrendingDown,
  BookOpen,
} from 'lucide-react';

interface DashboardStats {
  totalStudents: number;
  totalStaff: number;
  assignedClassCount?: number;
  totalSubjects?: number;
  attendanceToday: number;
  attendanceTotal: number;
  outstandingFees: number;
  currency: string;
  recentAttendance: { name: string; status: string; date: string }[];
  upcomingTimetable: { day: string; time: string; subject: string; class: string }[];
  trends: {
    students: number;
    staff: number;
    attendance: number;
    fees: number;
  };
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
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const isTeacher = session?.user?.role === 'TEACHER';
  const isLoadingSession = status === 'loading';


  const router = useRouter();

  useEffect(() => {
    if (session?.user?.role === 'SUPER_ADMIN') {
      router.replace('/feedback');
      return;
    }
  }, [session, router]);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/dashboard');
        const json = await res.json();
        if (json.success) {
          setStats(json.data);
        } else {
          setError(json.error ?? 'Failed to load dashboard');
        }
      } catch {
        setError('Network error while loading dashboard');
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

  function TrendBadge({ value }: { value: number }) {
    if (value === 0) return null;
    const isPositive = value > 0;
    return (
      <span className={`flex items-center text-xs font-bold ${isPositive ? 'text-success' : 'text-danger'}`}>
        {isPositive ? <TrendingUp className="h-3 w-3 mr-0.5" /> : <TrendingDown className="h-3 w-3 mr-0.5" />}
        {Math.abs(value)}%
      </span>
    );
  }

  const userName = session?.user?.firstName || 'Principal';

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Greetings Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-primary to-indigo-600 rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-primary/10">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-indigo-500/10 rounded-full blur-xl pointer-events-none" />
        
        <div className="relative z-10 max-w-xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold tracking-wide text-indigo-150">
            <span>✨ Academic Ledger OS</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            Welcome back, {userName}
          </h1>
          <p className="text-sm md:text-base text-white/80 leading-relaxed font-medium">
            Here&apos;s an overview of today&apos;s status in your school workspace. All systems are operating normally.
          </p>

        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger flex items-start gap-2.5">
          <span>{error}</span>
        </div>
      )}

      {/* Premium Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            {/* Total Students Card */}
            <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-primary/30 group">
              <div className="absolute top-0 right-0 w-20 h-20 bg-primary/5 rounded-bl-full transition-all duration-300 group-hover:bg-primary/10" />
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">
                  {isTeacher ? 'My Students' : 'Total Students'}
                </span>
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                  <Users className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
                    {stats?.totalStudents ?? 0}
                  </h3>
                  <TrendBadge value={stats?.trends?.students ?? 0} />
                </div>
                <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-primary animate-pulse" /> {isTeacher ? 'Assigned cohorts' : 'Live cohorts'}
                </p>
              </div>
            </div>

            {/* Total Staff / Classes Card */}
            <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-info/30 group">
              <div className="absolute top-0 right-0 w-20 h-20 bg-info/5 rounded-bl-full transition-all duration-300 group-hover:bg-info/10" />
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">
                  {isLoadingSession ? '...' : isTeacher ? 'Assigned Classes' : 'Academic Staff'}
                </span>
                <div className="p-2.5 rounded-xl bg-info/10 text-info">
                  <Building2 className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
                    {isTeacher ? (stats?.assignedClassCount ?? 0) : (stats?.totalStaff ?? 0)}
                  </h3>
                  <TrendBadge value={stats?.trends?.staff ?? 0} />
                </div>
                <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-info" /> {isTeacher ? 'Active streams' : 'Academic teachers'}
                </p>
              </div>
            </div>

            {/* Attendance Today Card */}
            <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-success/30 group">
              <div className="absolute top-0 right-0 w-20 h-20 bg-success/5 rounded-bl-full transition-all duration-300 group-hover:bg-success/10" />
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Attendance Rate</span>
                <div className="p-2.5 rounded-xl bg-success/10 text-success">
                  <ClipboardCheck className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
                    {attendanceRate}%
                  </h3>
                  <TrendBadge value={stats?.trends?.attendance ?? 0} />
                </div>
                <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-success" /> Present today
                </p>
              </div>
            </div>

            {/* Fourth Card: Fees for Admin, Subjects for Teacher */}
            {isAdmin ? (
              <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-warning/30 group">
                <div className="absolute top-0 right-0 w-20 h-20 bg-warning/5 rounded-bl-full transition-all duration-300 group-hover:bg-warning/10" />
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Outstanding Fees</span>
                  <div className="p-2.5 rounded-xl bg-warning/10 text-warning">
                    <Banknote className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
                      {stats?.currency ? `${stats.currency} ` : ''}{stats?.outstandingFees?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? '0.00'}
                    </h3>
                    <TrendBadge value={stats?.trends?.fees ?? 0} />
                  </div>
                  <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-danger" /> Pending collections
                  </p>
                </div>
              </div>
            ) : isTeacher ? (
              <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-warning/30 group">
                <div className="absolute top-0 right-0 w-20 h-20 bg-warning/5 rounded-bl-full transition-all duration-300 group-hover:bg-warning/10" />
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Assigned Subjects</span>
                  <div className="p-2.5 rounded-xl bg-warning/10 text-warning">
                    <BookOpen className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
                      {stats?.totalSubjects ?? 0}
                    </h3>
                  </div>
                  <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-warning" /> Specialized curriculum
                  </p>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Info Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Attendance Panel */}
        <div className="bg-white border border-border/80 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-4">
            <h2 className="text-base font-extrabold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <ClipboardCheck className="h-4.5 w-4.5 text-primary" />
              <span>Recent Attendance Actions</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-primary/10 text-primary rounded-full">Today</span>
          </div>

          {loading ? (
            <TableSkeleton rows={5} />
          ) : !stats?.recentAttendance || stats.recentAttendance.length === 0 ? (
            <div className="py-12 text-center">
              <ClipboardCheck className="h-10 w-10 text-text-muted mx-auto mb-3 opacity-40" />
              <p className="text-sm font-semibold text-text-secondary">No attendance actions recorded today.</p>
              <p className="text-xs text-text-muted mt-0.5">Records will list here as teachers take attendance.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {stats.recentAttendance.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-3 group">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="text-sm font-semibold text-text-primary group-hover:text-primary transition-colors">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold text-text-muted">
                    <span className="px-2.5 py-0.5 bg-success/15 text-success border border-success/10 rounded-full text-[10px]">{item.status}</span>
                    <span>{item.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Timetable Panel */}
        <div className="bg-white border border-border/80 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-border/60 mb-4">
            <h2 className="text-base font-extrabold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <Building2 className="h-4.5 w-4.5 text-info" />
              <span>Upcoming Subject Blocks</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-info/10 text-info rounded-full">Next up</span>
          </div>

          {loading ? (
            <TableSkeleton rows={5} />
          ) : !stats?.upcomingTimetable || stats.upcomingTimetable.length === 0 ? (
            <div className="py-12 text-center">
              <Building2 className="h-10 w-10 text-text-muted mx-auto mb-3 opacity-40" />
              <p className="text-sm font-semibold text-text-secondary">No scheduled subject slots.</p>
              <p className="text-xs text-text-muted mt-0.5">Classes and subject slots will sync here.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {stats.upcomingTimetable.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-3 group">
                  <div>
                    <span className="text-sm font-bold text-text-primary group-hover:text-info transition-colors">{item.subject}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-background border border-border text-text-secondary rounded-md ml-2">{item.class}</span>
                  </div>
                  <span className="text-xs font-semibold text-text-muted font-mono">{item.day} at {item.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
