'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  UserPlus,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { EmptyState } from '@/components/ui/EmptyState';
import { StaffModal } from '@/components/modules/staff/StaffModal';

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'ADMIN' | 'TEACHER';
  isActive: boolean;
  assignedClassIds: string[];
  assignedSubjectIds: string[];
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

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  const search = searchParams.get('search') || '';
  const roleFilter = searchParams.get('role') || '';
  const statusFilter = searchParams.get('status') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const isAdmin = session?.user?.role === 'ADMIN';

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      if (search) params.set('search', search);
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter === 'active') params.set('isActive', 'true');
      else if (statusFilter === 'inactive') params.set('isActive', 'false');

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
  }, [page, search, roleFilter, statusFilter]);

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

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      updateQuery('search', (e.target as HTMLInputElement).value);
    }
  }

  function openAddModal() {
    setEditingStaff(null);
    setModalOpen(true);
  }

  function openEditModal(staffMember: StaffMember) {
    setEditingStaff(staffMember);
    setModalOpen(true);
  }

  async function handleDeactivate(staffMember: StaffMember) {
    if (!confirm(`Deactivate ${staffMember.firstName} ${staffMember.lastName}?`)) return;

    try {
      const res = await fetch(`/api/staff/${staffMember._id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) {
        alert(json.error || 'Failed to deactivate');
        return;
      }
      fetchStaff();
    } catch {
      alert('Failed to deactivate');
    }
  }

  function getInitials(first: string, last: string) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }

  const roleBadgeVariant = (role: string) =>
    role === 'ADMIN' ? 'info' as const : 'primary' as const;

  const statusBadgeVariant = (active: boolean) =>
    active ? 'success' as const : 'neutral' as const;

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (member: StaffMember) => (
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-sm font-medium text-primary">
            {getInitials(member.firstName, member.lastName)}
          </div>
          <span className="font-medium text-text-primary">
            {member.firstName} {member.lastName}
          </span>
        </div>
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
      key: 'email',
      header: 'Email',
      render: (member: StaffMember) => (
        <span className="text-text-muted">{member.email}</span>
      ),
    },
    {
      key: 'classes',
      header: 'Assigned Classes',
      render: (member: StaffMember) => (
        <span className="text-text-secondary">
          {member.assignedClassIds.length}{' '}
          {member.assignedClassIds.length === 1 ? 'class' : 'classes'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (member: StaffMember) => (
        <Badge variant={statusBadgeVariant(member.isActive)}>
          {member.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (member: StaffMember) => (
        <div className="flex justify-end gap-1">
          {isAdmin && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openEditModal(member);
                }}
                className="rounded-md p-1.5 text-text-muted hover:bg-background hover:text-text-primary transition-colors"
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </button>
              {member.isActive && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeactivate(member);
                  }}
                  className="rounded-md p-1.5 text-text-muted hover:bg-danger-light hover:text-danger transition-colors"
                  title="Deactivate"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/staff/${member._id}`);
            }}
          >
            View
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-text-primary" style={{ fontFamily: 'var(--font-dm-serif-display)' }}>
          Staff
        </h1>
        {isAdmin && (
          <Button onClick={openAddModal}>
            <UserPlus className="h-4 w-4" />
            Add Staff
          </Button>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search by name or email..."
            defaultValue={search}
            onKeyDown={handleSearchKeyDown}
            className="block w-full rounded-md border border-border pl-9 pr-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
          />
        </div>
        {isAdmin && (
          <Select
            value={roleFilter}
            onChange={(e) => updateQuery('role', e.target.value)}
            options={[
              { value: '', label: 'All Roles' },
              { value: 'ADMIN', label: 'Admin' },
              { value: 'TEACHER', label: 'Teacher' },
            ]}
            className="w-36"
          />
        )}
        <Select
          value={statusFilter}
          onChange={(e) => updateQuery('status', e.target.value)}
          options={[
            { value: '', label: 'All Status' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'Inactive' },
          ]}
          className="w-36"
        />
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {!loading && staff.length === 0 && !error ? (
        <EmptyState
          icon={Users}
          title="No staff members yet"
          description="Add your first staff member to get started."
          action={isAdmin ? { label: 'Add Staff', onClick: openAddModal } : undefined}
        />
      ) : (
        <Table
          columns={columns}
          data={staff}
          loading={loading}
          onRowClick={(member: StaffMember) => router.push(`/staff/${member._id}`)}
          emptyMessage="No staff found."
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

      <StaffModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        staff={editingStaff}
        onSaved={fetchStaff}
      />
    </div>
  );
}
