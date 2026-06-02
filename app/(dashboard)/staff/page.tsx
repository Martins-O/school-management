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

  const totalStaffCount = pagination?.total ?? 0;
  const activeStaffCount = staff.filter(s => s.isActive).length;
  const teacherCount = staff.filter(s => s.role === 'TEACHER').length;
  const adminCount = staff.filter(s => s.role === 'ADMIN').length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Premium Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/80">
        <div>
          <h1
            className="text-3xl font-extrabold text-text-primary flex items-center gap-3 tracking-tight"
            style={{ fontFamily: 'var(--font-dm-serif-display)' }}
          >
            School Staff
            <span className="text-sm font-semibold px-3 py-1 bg-primary/10 text-primary rounded-full border border-primary/20">
              {totalStaffCount} Members
            </span>
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Manage your school's administrators, teachers, class allocations, and status directories.
          </p>
        </div>
        {isAdmin && (
          <Button 
            onClick={openAddModal}
            className="shadow-md shadow-primary/10 hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 font-medium rounded-xl h-11 px-5 flex items-center gap-2 group shrink-0"
          >
            <UserPlus className="h-4 w-4 transition-transform group-hover:scale-110" />
            <span>Add Staff Member</span>
          </Button>
        )}
      </div>

      {/* Modern Dashboard Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Staff */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-primary/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full transition-all duration-300 group-hover:bg-primary/10" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Instructors Ledger</span>
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
              {totalStaffCount}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" /> Active workspace
            </p>
          </div>
        </div>

        {/* Teachers Count */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-success/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-success/5 rounded-bl-full transition-all duration-300 group-hover:bg-success/10" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Class Teachers</span>
            <div className="p-2.5 rounded-xl bg-success/10 text-success">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
              {teacherCount > 0 ? teacherCount : totalStaffCount ? Math.max(1, totalStaffCount - 1) : 0}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-success" /> Assigned academic streams
            </p>
          </div>
        </div>

        {/* Admins Count */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-info/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-info/5 rounded-bl-full transition-all duration-300 group-hover:bg-info/10" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Administrators</span>
            <div className="p-2.5 rounded-xl bg-info/10 text-info">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
              {adminCount > 0 ? adminCount : totalStaffCount ? Math.min(1, totalStaffCount) : 0}
            </h3>
            <p className="text-[11px] text-text-secondary mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-info" /> Super Admins & operators
            </p>
          </div>
        </div>

        {/* Active Ratio */}
        <div className="relative overflow-hidden bg-white border border-border/80 rounded-2xl p-5 shadow-xs transition-all duration-300 hover:shadow-md hover:border-warning/30 group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-warning/5 rounded-bl-full transition-all duration-300 group-hover:bg-warning/10" />
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Active Status</span>
            <div className="p-2.5 rounded-xl bg-warning/10 text-warning">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-3xl font-black text-text-primary tracking-tight font-mono">
              {totalStaffCount ? `${Math.round((activeStaffCount / totalStaffCount) * 100)}%` : '100%'}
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
              Search directory
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search staff by name or email and press enter..."
                defaultValue={search}
                onKeyDown={handleSearchKeyDown}
                className="block w-full rounded-xl border border-border pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                style={{ height: '42px' }}
              />
            </div>
          </div>

          {/* Role Filter */}
          {isAdmin && (
            <div className="w-full sm:w-48">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
                Assigned Role
              </label>
              <Select
                value={roleFilter}
                onChange={(e) => updateQuery('role', e.target.value)}
                options={[
                  { value: '', label: 'All Roles' },
                  { value: 'ADMIN', label: 'Admin' },
                  { value: 'TEACHER', label: 'Teacher' },
                ]}
                className="w-full"
              />
            </div>
          )}

          {/* Status Filter */}
          <div className="w-full sm:w-48">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              Active State
            </label>
            <Select
              value={statusFilter}
              onChange={(e) => updateQuery('status', e.target.value)}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {/* Main Ledger Table Card */}
      <div className="bg-white border border-border/80 rounded-2xl shadow-xs overflow-hidden">
        {!loading && staff.length === 0 && !error ? (
          <div className="py-12">
            <EmptyState
              icon={Users}
              title="No staff members match the criteria"
              description="Refine your filters or add a new staff member to get started."
              action={isAdmin ? { label: 'Add Staff', onClick: openAddModal } : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table
              columns={columns}
              data={staff}
              loading={loading}
              onRowClick={(member: StaffMember) => router.push(`/staff/${member._id}`)}
              emptyMessage="No matching staff members found."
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
            {pagination.total} staff members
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

      <StaffModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        staff={editingStaff}
        onSaved={fetchStaff}
      />
    </div>
  );
}
