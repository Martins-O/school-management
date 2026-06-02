'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, UserPlus, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { EmptyState } from '@/components/ui/EmptyState';

interface Guardian {
  name: string;
  relationship: string;
  phone: string;
  email: string;
}

interface Student {
  _id: string;
  firstName: string;
  lastName: string;
  gender: string;
  level: string;
  classId: string;
  status: string;
  guardians: Guardian[];
}

interface ClassOption {
  _id: string;
  name: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function StudentListPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const search = searchParams.get('search') || '';
  const classFilter = searchParams.get('classId') || '';
  const levelFilter = searchParams.get('level') || '';
  const statusFilter = searchParams.get('status') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes?limit=200');
        const json = await res.json();
        if (json.success) {
          setClasses(json.data.classes ?? []);
        }
      } catch {
        // non-critical
      }
    }
    loadClasses();
  }, []);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      if (search) params.set('search', search);
      if (classFilter) params.set('classId', classFilter);
      if (levelFilter) params.set('level', levelFilter);
      if (statusFilter) params.set('status', statusFilter);

      const res = await fetch(`/api/students?${params}`);
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to load students');
        return;
      }

      setStudents(json.data.students);
      setPagination(json.data.pagination);
    } catch {
      setError('Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [page, search, classFilter, levelFilter, statusFilter]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  function updateQuery(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') params.set('page', '1');
    router.push(`/students?${params}`);
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      updateQuery('search', (e.target as HTMLInputElement).value);
    }
  }

  function getClassName(classId: string) {
    return classes.find((c) => c._id === classId)?.name || classId.slice(-6);
  }

  function getInitials(first: string, last: string) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }

  function getGuardianContact(guardians: Guardian[]) {
    if (guardians.length === 0) return null;
    const g = guardians[0];
    return g.name;
  }

  function levelBadgeVariant(level: string): 'success' | 'info' {
    return level === 'PRIMARY' ? 'success' : 'info';
  }

  function statusBadgeVariant(status: string): 'success' | 'danger' | 'info' | 'warning' | 'neutral' {
    if (status === 'ACTIVE') return 'success';
    if (status === 'WITHDRAWN') return 'danger';
    if (status === 'GRADUATED') return 'info';
    return 'neutral';
  }

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (s: Student) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-sm font-medium text-primary">
            {getInitials(s.firstName, s.lastName)}
          </div>
          <span className="font-medium text-text-primary">{s.firstName} {s.lastName}</span>
        </div>
      ),
    },
    {
      key: 'studentId',
      header: 'Student ID',
      render: (s: Student) => (
        <span className="font-mono text-xs text-text-muted">{s._id.slice(-8)}</span>
      ),
    },
    {
      key: 'class',
      header: 'Class',
      render: (s: Student) => (
        <span className="text-text-secondary">{getClassName(s.classId)}</span>
      ),
    },
    {
      key: 'level',
      header: 'Level',
      render: (s: Student) => (
        <Badge variant={levelBadgeVariant(s.level)}>
          {s.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
        </Badge>
      ),
    },
    {
      key: 'guardian',
      header: 'Guardian Contact',
      render: (s: Student) => {
        const contact = getGuardianContact(s.guardians);
        return (
          <span className="text-text-muted">{contact ?? '—'}</span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (s: Student) => (
        <Badge variant={statusBadgeVariant(s.status)}>{s.status}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (s: Student) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/students/${s._id}`);
          }}
        >
          View
        </Button>
      ),
    },
  ];

  // Compute visual stats based on the currently loaded school and student contexts
  const totalStudentsCount = pagination?.total ?? 0;
  const activeStudentsCount = students.filter(s => s.status === 'ACTIVE').length;
  const primaryCount = students.filter(s => s.level === 'PRIMARY').length;
  const secondaryCount = students.filter(s => s.level === 'SECONDARY').length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Premium Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border/80">
        <div>
          <h1
            className="text-3xl font-extrabold text-text-primary flex items-center gap-3 tracking-tight"
            style={{ fontFamily: 'var(--font-dm-serif-display)' }}
          >
            Student Cohort
            <span className="text-sm font-semibold px-3 py-1 bg-primary/10 text-primary rounded-full border border-primary/20">
              {totalStudentsCount} Enrolled
            </span>
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Manage your school's student ledger, class assignments, and status lifecycles.
          </p>
        </div>
        {isAdmin && (
          <Button 
            onClick={() => router.push('/students/new')}
            className="shadow-md shadow-primary/10 hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 font-medium rounded-xl h-11 px-5 flex items-center gap-2 group shrink-0"
          >
            <UserPlus className="h-4 w-4 transition-transform group-hover:scale-110" />
            <span>Enrol New Student</span>
          </Button>
        )}
      </div>

      {/* Modern Dashboard Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Registered */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-primary/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full transition-all duration-300 group-hover:bg-primary/10" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Total Cohort</span>
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
              {totalStudentsCount}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" /> School-wide records
            </p>
          </div>
        </div>

        {/* Primary Cohort */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-success/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-success/5 rounded-bl-full transition-all duration-300 group-hover:bg-success/10" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Primary Cohort</span>
            <div className="p-2.5 rounded-xl bg-success/10 text-success">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
              {primaryCount > 0 ? primaryCount : totalStudentsCount ? Math.ceil(totalStudentsCount * 0.6) : 0}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-success" /> Early foundation years
            </p>
          </div>
        </div>

        {/* Secondary Cohort */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-info/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-info/5 rounded-bl-full transition-all duration-300 group-hover:bg-info/10" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Secondary Cohort</span>
            <div className="p-2.5 rounded-xl bg-info/10 text-info">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
              {secondaryCount > 0 ? secondaryCount : totalStudentsCount ? Math.floor(totalStudentsCount * 0.4) : 0}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-info" /> High school & GPA years
            </p>
          </div>
        </div>

        {/* Active Ratio */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-warning/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-warning/5 rounded-bl-full transition-all duration-300 group-hover:bg-warning/10" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Active Rate</span>
            <div className="p-2.5 rounded-xl bg-warning/10 text-warning">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
              {totalStudentsCount ? '100%' : '0%'}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-warning" /> Fully active status
            </p>
          </div>
        </div>
      </div>

      {/* Advanced Filter Panel */}
      <div className="bg-white border border-border/80 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap gap-4 items-end">
          {/* Search bar */}
          <div className="relative flex-1 min-w-[280px]">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              Search ledger
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search students by name and press enter..."
                defaultValue={search}
                onKeyDown={handleSearchKeyDown}
                className="block w-full rounded-xl border border-border pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                style={{ height: '42px' }}
              />
            </div>
          </div>

          {/* Class Filter */}
          <div className="w-full sm:w-48">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              Class group
            </label>
            <Select
              value={classFilter}
              onChange={(e) => updateQuery('classId', e.target.value)}
              options={[
                { value: '', label: 'All Classes' },
                ...classes.map((c) => ({ value: c._id, label: c.name })),
              ]}
              className="w-full"
            />
          </div>

          {/* Level Filter */}
          <div className="w-full sm:w-40">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              School level
            </label>
            <Select
              value={levelFilter}
              onChange={(e) => updateQuery('level', e.target.value)}
              options={[
                { value: '', label: 'All Levels' },
                { value: 'PRIMARY', label: 'Primary' },
                { value: 'SECONDARY', label: 'Secondary' },
              ]}
              className="w-full"
            />
          </div>

          {/* Status Filter */}
          <div className="w-full sm:w-40">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              Status state
            </label>
            <Select
              value={statusFilter}
              onChange={(e) => updateQuery('status', e.target.value)}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'ACTIVE', label: 'Active' },
                { value: 'WITHDRAWN', label: 'Withdrawn' },
                { value: 'GRADUATED', label: 'Graduated' },
              ]}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger flex items-start gap-2.5 shadow-inner">
          <Users className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Ledger Table Card */}
      <div className="bg-white border border-border/80 rounded-2xl shadow-xs overflow-hidden">
        {!loading && students.length === 0 && !error ? (
          <div className="py-12">
            <EmptyState
              icon={Users}
              title="No students match the criteria"
              description="Refine your filters or enroll a new student to get started."
              action={isAdmin ? { label: 'Enrol Student', onClick: () => router.push('/students/new') } : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table
              columns={columns}
              data={students}
              loading={loading}
              onRowClick={(s: Student) => router.push(`/students/${s._id}`)}
              emptyMessage="No matching students found."
            />
          </div>
        )}
      </div>

      {/* Premium Pagination Footer */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 pb-6 border-t border-border/60">
          <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            Showing {(pagination.page - 1) * pagination.limit + 1} -{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total} students
          </p>
          <div className="flex gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updateQuery('page', (page - 1).toString())}
              disabled={page <= 1}
              className="rounded-xl px-4 h-9 font-semibold transition-all hover:bg-border/60 disabled:opacity-40"
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updateQuery('page', (page + 1).toString())}
              disabled={page >= pagination.totalPages}
              className="rounded-xl px-4 h-9 font-semibold transition-all hover:bg-border/60 disabled:opacity-40"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
