'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'ADMIN' | 'TEACHER';
  isActive: boolean;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function StaffListPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const search = searchParams.get('search') || '';
  const roleFilter = searchParams.get('role') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      if (search) params.set('search', search);
      if (roleFilter) params.set('role', roleFilter);

      const res = await fetch(`/api/staff?${params}`);
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to load staff');
        return;
      }

      setStaff(json.data.staff);
      setPagination(json.data.pagination);
    } catch {
      setError('Failed to load staff');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  function updateQuery(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') params.set('page', '1');
    router.push(`/staff?${params}`);
  }

  const isAdmin = session?.user?.role === 'ADMIN';

  const roleBadgeVariant = (role: string) => role === 'ADMIN' ? 'info' as const : 'success' as const;
  const statusBadgeVariant = (active: boolean) => active ? 'success' as const : 'danger' as const;

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (member: StaffMember) => (
        <span className="font-medium text-text-primary">{member.firstName} {member.lastName}</span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (member: StaffMember) => (
        <span className="text-text-muted">{member.email}</span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (member: StaffMember) => (
        <Badge variant={roleBadgeVariant(member.role)}>{member.role}</Badge>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (member: StaffMember) => (
        <Badge variant={statusBadgeVariant(member.isActive)}>{member.isActive ? 'Active' : 'Inactive'}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (member: StaffMember) => (
        <Button variant="ghost" size="sm" onClick={() => router.push(`/staff/${member._id}`)}>
          View
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Staff</h1>
        {isAdmin && (
          <Button onClick={() => router.push('/staff/create')}>
            Add Staff
          </Button>
        )}
      </div>

      <div className="mb-4 flex gap-4">
        <input
          type="text"
          placeholder="Search by name or email..."
          defaultValue={search}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              updateQuery('search', (e.target as HTMLInputElement).value);
            }
          }}
          className="flex-1 rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
        />
        {isAdmin && (
          <Select
            value={roleFilter}
            onChange={(e) => updateQuery('role', e.target.value)}
            options={[
              { value: '', label: 'All roles' },
              { value: 'ADMIN', label: 'Admin' },
              { value: 'TEACHER', label: 'Teacher' },
            ]}
            className="w-40"
          />
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <Table
        columns={columns}
        data={staff}
        loading={loading}
        emptyMessage="No staff found."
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
