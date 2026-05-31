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

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h1
            className="text-2xl font-semibold text-text-primary"
            style={{ fontFamily: 'var(--font-dm-serif-display)' }}
          >
            Students
          </h1>
          {pagination && (
            <span className="rounded-full bg-background border border-border px-2.5 py-0.5 text-xs font-medium text-text-muted">
              {pagination.total}
            </span>
          )}
        </div>
        {isAdmin && (
          <Button onClick={() => router.push('/students/new')}>
            <UserPlus className="h-4 w-4" />
            Enrol Student
          </Button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search by name..."
            defaultValue={search}
            onKeyDown={handleSearchKeyDown}
            className="block w-full rounded-md border border-border pl-9 pr-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
          />
        </div>
        <Select
          value={classFilter}
          onChange={(e) => updateQuery('classId', e.target.value)}
          options={[
            { value: '', label: 'All Classes' },
            ...classes.map((c) => ({ value: c._id, label: c.name })),
          ]}
          className="w-44"
        />
        <Select
          value={levelFilter}
          onChange={(e) => updateQuery('level', e.target.value)}
          options={[
            { value: '', label: 'All Levels' },
            { value: 'PRIMARY', label: 'Primary' },
            { value: 'SECONDARY', label: 'Secondary' },
          ]}
          className="w-36"
        />
        <Select
          value={statusFilter}
          onChange={(e) => updateQuery('status', e.target.value)}
          options={[
            { value: '', label: 'All Status' },
            { value: 'ACTIVE', label: 'Active' },
            { value: 'WITHDRAWN', label: 'Withdrawn' },
            { value: 'GRADUATED', label: 'Graduated' },
          ]}
          className="w-36"
        />
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {!loading && students.length === 0 && !error ? (
        <EmptyState
          icon={Users}
          title="No students yet"
          description="Enrol your first student to get started."
          action={isAdmin ? { label: 'Enrol Student', onClick: () => router.push('/students/new') } : undefined}
        />
      ) : (
        <Table
          columns={columns}
          data={students}
          loading={loading}
          onRowClick={(s: Student) => router.push(`/students/${s._id}`)}
          emptyMessage="No students found."
        />
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-text-muted">
            Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updateQuery('page', (page - 1).toString())}
              disabled={page <= 1}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updateQuery('page', (page + 1).toString())}
              disabled={page >= pagination.totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
