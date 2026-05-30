'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';

interface Student extends Record<string, unknown> {
  _id: string;
  firstName: string;
  lastName: string;
  gender: string;
  level: string;
  classId: string;
  status: string;
  dateOfBirth: string;
  enrollmentDate: string;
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
        const res = await fetch('/api/classes?limit=100');
        const json = await res.json();
        if (json.success) {
          setClasses(json.data.classes);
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

  const getClassName = (classId: string) => {
    return classes.find((c) => c._id === classId)?.name || classId.slice(-6);
  };

  function statusVariant(status: string): 'success' | 'danger' | 'info' | 'warning' | 'neutral' {
    if (status === 'ACTIVE') return 'success';
    if (status === 'WITHDRAWN') return 'danger';
    if (status === 'GRADUATED') return 'info';
    return 'neutral';
  }

  const columns = [
    { key: 'name', header: 'Name', render: (s: Student) => <span className="font-semibold text-text-primary">{s.firstName} {s.lastName}</span> },
    { key: 'gender', header: 'Gender', render: (s: Student) => <span className="capitalize text-text-secondary">{s.gender.toLowerCase()}</span> },
    { key: 'level', header: 'Level', render: (s: Student) => <span className="text-text-secondary">{s.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</span> },
    { key: 'class', header: 'Class', render: (s: Student) => <span className="text-text-secondary">{getClassName(s.classId)}</span> },
    { key: 'status', header: 'Status', render: (s: Student) => <Badge variant={statusVariant(s.status)}>{s.status}</Badge> },
    { key: 'actions', header: 'Actions', render: (s: Student) => <button onClick={() => router.push(`/students/${s._id}`)} className="text-primary hover:text-primary-dark">View</button>, className: 'text-right' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Students</h1>
        {isAdmin && (
          <Button onClick={() => router.push('/students/create')}>
            Enrol Student
          </Button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-4">
        <input
          type="text"
          placeholder="Search by name..."
          defaultValue={search}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              updateQuery('search', (e.target as HTMLInputElement).value);
            }
          }}
          className="flex-1 min-w-[200px] rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted"
        />
        <Select
          value={classFilter}
          onChange={(e) => updateQuery('classId', e.target.value)}
          options={[
            { value: '', label: 'All classes' },
            ...classes.map((c) => ({ value: c._id, label: c.name })),
          ]}
        />
        <Select
          value={levelFilter}
          onChange={(e) => updateQuery('level', e.target.value)}
          options={[
            { value: '', label: 'All levels' },
            { value: 'PRIMARY', label: 'Primary' },
            { value: 'SECONDARY', label: 'Secondary' },
          ]}
        />
        <Select
          value={statusFilter}
          onChange={(e) => updateQuery('status', e.target.value)}
          options={[
            { value: '', label: 'All statuses' },
            { value: 'ACTIVE', label: 'Active' },
            { value: 'WITHDRAWN', label: 'Withdrawn' },
            { value: 'GRADUATED', label: 'Graduated' },
          ]}
        />
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <Table
        columns={columns}
        data={students}
        loading={loading}
        emptyMessage="No students found."
      />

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
