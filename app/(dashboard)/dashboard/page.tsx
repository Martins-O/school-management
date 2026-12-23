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
  ArrowRight,
  CalendarDays,
  Sparkles,
  Search,
  Plus,
  Minus,
  CreditCard,
  Wallet,
  MoreHorizontal,
  Target,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface DashboardStats {
  totalStudents: number;
  totalStaff: number;
  assignedClassCount?: number;
  totalSubjects?: number;
  attendanceToday: number;
  attendanceTotal: number;
  outstandingFees: number;
  collectedThisTerm?: number;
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

interface FeeRow {
  _id: string;
  amount: number;
  currency: string;
  status: string;
  description: string;
  createdAt: string;
  studentId?: { firstName: string; lastName: string } | null;
  feeStructureId?: { name: string } | null;
}

interface FeeStructureRow {
  _id: string;
  name: string;
  amount: number;
  currency: string;
  applicableTo: string;
  isActive: boolean;
}

interface AnalyticsData {
  attendanceTrend?: { month: string; present: number; absent: number }[];
}

function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
      <div className="flex items-start justify-between">
        <div className="skeleton h-10 w-10 rounded-xl" />
        <div className="skeleton h-3 w-12" />
      </div>
      <div className="mt-5 space-y-2">
        <div className="skeleton h-7 w-24" />
        <div className="skeleton h-3 w-28" />
      </div>
    </div>
  );
}

function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <div className="skeleton h-4 w-1/2" />
          <div className="skeleton h-4 w-16" />
        </div>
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

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [fees, setFees] = useState<FeeRow[]>([]);
  const [feeStructures, setFeeStructures] = useState<FeeStructureRow[]>([]);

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

    // Load analytics for the statistic chart
    fetch('/api/analytics')
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setAnalytics(json.data);
      })
      .catch(() => {});

    // Load recent transactions (admin only)
    if (isAdmin) {
      fetch('/api/finance/fees?limit=8')
        .then((r) => r.json())
        .then((json) => {
          if (json.success) setFees(json.data.fees ?? []);
        })
        .catch(() => {});

      fetch('/api/finance/fee-structures?limit=4')
        .then((r) => r.json())
        .then((json) => {
          if (json.success) setFeeStructures(json.data.structures ?? []);
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  const attendanceRate =
    stats && stats.attendanceTotal > 0
      ? Math.round((stats.attendanceToday / stats.attendanceTotal) * 100)
      : 0;

  function TrendBadge({ value }: { value: number }) {
    if (value === 0) return null;
    const isPositive = value > 0;
    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
          isPositive ? 'bg-success-light text-success' : 'bg-danger-light text-danger'
        }`}
      >
        {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
        {Math.abs(value)}%
      </span>
    );
  }

  const userName = session?.user?.firstName || 'Principal';
  const currency = stats?.currency || '';

  const chartData = (analytics?.attendanceTrend ?? []).slice(-8).map((d) => ({
    name: d.month,
    present: d.present,
    absent: d.absent,
  }));

  const outstandingTotal = stats?.outstandingFees ?? 0;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 duration-300">
      {/* Greeting banner */}
      <section className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid-white bg-grid opacity-40" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-white/75">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {isTeacher ? 'Teacher workspace' : 'School overview'}
            </span>
            <h1 className="mt-4 text-balance font-display text-[34px] font-semibold leading-[1.1] tracking-tight text-white sm:text-[42px]">
              Welcome back, {userName}.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/70">
              {isTeacher
                ? "Here is today’s snapshot of your classes, attendance, and upcoming lessons."
                : "Here is today’s snapshot of students, attendance, staff, and fee collections across your school."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => router.push('/attendance')}
              className="inline-flex items-center gap-2 rounded-xl bg-cream px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-cream/90"
            >
              <ClipboardCheck className="h-4 w-4" /> Take attendance
            </button>
            {isAdmin && (
              <button
                onClick={() => router.push('/students/new')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                <Users className="h-4 w-4" /> Add student
              </button>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-danger/20 bg-danger-light p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {/* Metric cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => router.push('/students')}
              className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary">
                  <Users className="h-5 w-5" />
                </span>
                <TrendBadge value={stats?.trends?.students ?? 0} />
              </div>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                {isTeacher ? 'My students' : 'Total students'}
              </p>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <h2 className="font-display text-[34px] font-semibold leading-none tracking-tight text-text-primary">
                  {stats?.totalStudents ?? 0}
                </h2>
                <ArrowRight className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push(isTeacher ? '/classes' : '/staff')}
              className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-info/30 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-info-light text-info">
                  <Building2 className="h-5 w-5" />
                </span>
                <TrendBadge value={stats?.trends?.staff ?? 0} />
              </div>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                {isLoadingSession ? 'Loading...' : isTeacher ? 'Assigned classes' : 'Academic staff'}
              </p>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <h2 className="font-display text-[34px] font-semibold leading-none tracking-tight text-text-primary">
                  {isTeacher ? (stats?.assignedClassCount ?? 0) : (stats?.totalStaff ?? 0)}
                </h2>
                <ArrowRight className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-info" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push('/attendance')}
              className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-success/30 hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-light text-success">
                  <ClipboardCheck className="h-5 w-5" />
                </span>
                <TrendBadge value={stats?.trends?.attendance ?? 0} />
              </div>
              <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                Attendance rate
              </p>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <h2 className="font-display text-[34px] font-semibold leading-none tracking-tight text-text-primary">
                  {attendanceRate}%
                </h2>
                <span className="text-[11px] font-medium text-text-muted">
                  {stats?.attendanceToday ?? 0} of {stats?.attendanceTotal ?? 0} present
                </span>
              </div>
            </button>

            {isAdmin ? (
              <button
                type="button"
                onClick={() => router.push('/finance')}
                className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-light text-accent-dark">
                    <Banknote className="h-5 w-5" />
                  </span>
                  <TrendBadge value={stats?.trends?.fees ?? 0} />
                </div>
                <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                  Outstanding fees
                </p>
                <div className="mt-1.5 flex items-end justify-between gap-2">
                  <h2 className="truncate font-display text-[28px] font-semibold leading-none tracking-tight text-text-primary">
                    {currency ? `${currency} ` : ''}
                    {stats?.outstandingFees?.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }) ?? '0.00'}
                  </h2>
                  <ArrowRight className="h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent-dark" />
                </div>
              </button>
            ) : isTeacher ? (
              <button
                type="button"
                onClick={() => router.push('/academic')}
                className="group relative overflow-hidden rounded-2xl border border-border bg-surface p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-light text-accent-dark">
                    <BookOpen className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                  Assigned subjects
                </p>
                <div className="mt-1.5 flex items-end justify-between gap-2">
                  <h2 className="font-display text-[34px] font-semibold leading-none tracking-tight text-text-primary">
                    {stats?.totalSubjects ?? 0}
                  </h2>
                  <ArrowRight className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent-dark" />
                </div>
              </button>
            ) : null}
          </>
        )}
      </section>

      {/* Statistic chart + card widget */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-2">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-semibold text-text-primary">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-light text-primary">
                <TrendingUp className="h-4 w-4" />
              </span>
              Statistic
            </h2>
            <span className="text-xs font-medium text-text-muted">Attendance trend</span>
          </div>
          {chartData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-text-muted">
              No attendance data yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#437EF7" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#437EF7" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EAECF0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#878D97' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#878D97' }} axisLine={false} tickLine={false} width={32} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #EAECF0',
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="present"
                    stroke="#437EF7"
                    strokeWidth={2}
                    fill="url(#presentGrad)"
                    name="Present"
                  />
                  <Area
                    type="monotone"
                    dataKey="absent"
                    stroke="#F04438"
                    strokeWidth={2}
                    fill="transparent"
                    name="Absent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Card widget */}
        <div className="flex flex-col gap-4">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-dark p-6 text-white shadow-lg">
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
                  School wallet
                </span>
                <CreditCard className="h-5 w-5 text-white/70" />
              </div>
              <p className="mt-4 text-[11px] font-medium text-white/60">Outstanding balance</p>
              <h3 className="mt-1 font-display text-[28px] font-semibold leading-none tracking-tight">
                {currency ? `${currency} ` : ''}
                {outstandingTotal.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </h3>
              <div className="mt-6 flex gap-2.5">
                <button
                  onClick={() => router.push('/finance')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-white/90"
                >
                  <Plus className="h-4 w-4" /> Top up
                </button>
                <button
                  onClick={() => router.push('/finance')}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.08] px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15"
                >
                  <Minus className="h-4 w-4" /> Withdraw
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-success-light text-success">
                <Wallet className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                  Collected this term
                </p>
                <p className="mt-0.5 font-display text-[20px] font-semibold text-text-primary">
                  {currency ? `${currency} ` : ''}
                  {(stats?.collectedThisTerm ?? 0).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Transaction list + saving plans */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs lg:col-span-2">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-semibold text-text-primary">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-info-light text-info">
                <Banknote className="h-4 w-4" />
              </span>
              Transaction
            </h2>
            <button
              onClick={() => router.push('/finance')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View all
            </button>
          </div>

          {loading ? (
            <TableSkeleton rows={6} />
          ) : !isAdmin ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-text-primary">Finance is admin-only</p>
              <p className="mt-1 text-xs text-text-secondary">
                Ask your school admin for fee details.
              </p>
            </div>
          ) : fees.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-text-primary">No transactions yet</p>
              <p className="mt-1 text-xs text-text-secondary">
                Invoices will appear here once generated.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {fees.map((fee) => {
                const name = fee.studentId
                  ? `${fee.studentId.firstName} ${fee.studentId.lastName}`
                  : 'Student';
                const initials = name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('');
                const statusColor =
                  fee.status === 'PAID'
                    ? 'bg-success-light text-success'
                    : fee.status === 'PARTIAL'
                    ? 'bg-warning-light text-warning'
                    : 'bg-danger-light text-danger';
                return (
                  <div
                    key={fee._id}
                    className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text-primary">{name}</p>
                        <p className="truncate text-[11px] text-text-secondary">
                          {fee.feeStructureId?.name ?? fee.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${statusColor}`}>
                        {fee.status}
                      </span>
                      <span className="font-mono text-sm font-semibold text-text-primary">
                        {fee.currency ? `${fee.currency} ` : ''}
                        {fee.amount.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Saving plans */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-semibold text-text-primary">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-light text-accent-dark">
                <Target className="h-4 w-4" />
              </span>
              Saving plans
            </h2>
            <button
              onClick={() => router.push('/finance')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Manage
            </button>
          </div>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : !isAdmin ? (
            <div className="py-8 text-center">
              <p className="text-xs text-text-secondary">Admin only.</p>
            </div>
          ) : feeStructures.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-semibold text-text-primary">No fee structures</p>
              <p className="mt-1 text-xs text-text-secondary">
                Create fee structures in Finance.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {feeStructures.slice(0, 4).map((fs) => (
                <div
                  key={fs._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">{fs.name}</p>
                    <p className="text-[11px] text-text-muted">{fs.applicableTo}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-semibold text-text-primary">
                      {fs.currency ? `${fs.currency} ` : ''}
                      {fs.amount.toLocaleString('en-US')}
                    </p>
                    <span
                      className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                        fs.isActive
                          ? 'bg-success-light text-success'
                          : 'bg-background text-text-muted'
                      }`}
                    >
                      {fs.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent attendance + upcoming lessons */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-semibold text-text-primary">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-success-light text-success">
                <ClipboardCheck className="h-4 w-4" />
              </span>
              Recent attendance
            </h2>
            <button
              onClick={() => router.push('/attendance')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View all
            </button>
          </div>

          {loading ? (
            <TableSkeleton rows={5} />
          ) : !stats?.recentAttendance || stats.recentAttendance.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-background text-text-muted">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-text-primary">No attendance recorded today</p>
              <p className="mt-1 text-xs text-text-secondary">
                Records will appear here as teachers mark their registers.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {stats.recentAttendance.map((item, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
                      {item.name
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('')}
                    </span>
                    <span className="truncate text-sm font-semibold text-text-primary">{item.name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="rounded-full bg-success-light px-2.5 py-0.5 text-[10px] font-semibold text-success">
                      {item.status}
                    </span>
                    <span className="hidden text-[11px] text-text-muted sm:inline">{item.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
            <h2 className="flex items-center gap-2.5 font-display text-xl font-semibold text-text-primary">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-info-light text-info">
                <CalendarDays className="h-4 w-4" />
              </span>
              Upcoming lessons
            </h2>
            <button
              onClick={() => router.push('/academic/timetable')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Timetable
            </button>
          </div>

          {loading ? (
            <TableSkeleton rows={5} />
          ) : !stats?.upcomingTimetable || stats.upcomingTimetable.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-background text-text-muted">
                <CalendarDays className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-text-primary">No scheduled lessons</p>
              <p className="mt-1 text-xs text-text-secondary">
                Timetable slots will appear here once lessons are added.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {stats.upcomingTimetable.map((item, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">{item.subject}</p>
                    <p className="mt-0.5 text-[11px] text-text-secondary">{item.class}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-text-secondary">
                    {item.day} · {item.time}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
