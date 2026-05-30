'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, AlertTriangle, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { StaffModal } from '@/components/modules/staff/StaffModal';

interface StaffDetail {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'ADMIN' | 'TEACHER';
  assignedClassIds: string[];
  assignedSubjectIds: string[];
  isActive: boolean;
  createdAt: string;
}

interface ClassOption {
  _id: string;
  name: string;
}

interface SubjectOption {
  _id: string;
  name: string;
}

export default function StaffDetailPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();

  const [staff, setStaff] = useState<StaffDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);

  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [editModalOpen, setEditModalOpen] = useState(false);

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const [staffRes, classRes, subjectRes] = await Promise.all([
          fetch(`/api/staff/${params.id}`),
          fetch('/api/classes?limit=200'),
          fetch('/api/academic/subjects?limit=200'),
        ]);

        const staffJson = await staffRes.json();
        const classJson = await classRes.json();
        const subjectJson = await subjectRes.json();

        if (!staffJson.success) {
          setError(staffJson.error || 'Failed to load staff');
          return;
        }

        setStaff(staffJson.data.staff);
        if (classJson.success) setClasses(classJson.data.classes ?? []);
        if (subjectJson.success) setSubjects(subjectJson.data.subjects ?? []);
      } catch {
        setError('Failed to load staff');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id]);

  async function handleDeactivate() {
    setDeactivating(true);
    setError('');

    try {
      const res = await fetch(`/api/staff/${params.id}`, { method: 'DELETE' });
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to deactivate');
        return;
      }

      setStaff(json.data.staff);
      setShowDeactivateConfirm(false);
    } catch {
      setError('Failed to deactivate');
    } finally {
      setDeactivating(false);
    }
  }

  async function handleResetPassword() {
    setResettingPassword(true);
    setPasswordError('');

    try {
      const res = await fetch(`/api/staff/${params.id}/reset-password`, {
        method: 'POST',
      });
      const json = await res.json();

      if (!json.success) {
        setPasswordError(json.error || 'Failed to reset password');
        return;
      }

      setTempPassword(json.data.temporaryPassword);
      setShowResetConfirm(false);
    } catch {
      setPasswordError('Failed to reset password');
    } finally {
      setResettingPassword(false);
    }
  }

  function getInitials(first: string, last: string) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }

  if (loading) {
    return <LoadingSkeleton lines={4} />;
  }

  if (error && !staff) {
    return (
      <div className="rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
    );
  }

  if (!staff) {
    return <p className="text-text-muted">Staff member not found.</p>;
  }

  return (
    <div>
      <button
        onClick={() => router.push('/staff')}
        className="mb-4 flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Staff
      </button>

      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-xl font-bold text-primary">
            {getInitials(staff.firstName, staff.lastName)}
          </div>
          <div>
            <h1
              className="text-2xl font-semibold text-text-primary"
              style={{ fontFamily: 'var(--font-dm-serif-display)' }}
            >
              {staff.firstName} {staff.lastName}
            </h1>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant={staff.role === 'ADMIN' ? 'info' : 'primary'}>
                {staff.role}
              </Badge>
              <Badge variant={staff.isActive ? 'success' : 'neutral'}>
                {staff.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
          </div>
        </div>
        {isAdmin && (
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => setEditModalOpen(true)}
            >
              Edit
            </Button>
            {staff.isActive && (
              <Button
                variant="danger"
                onClick={() => setShowDeactivateConfirm(true)}
              >
                Deactivate
              </Button>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">Contact & Account</h2>
            <dl className="space-y-4">
              <div>
                <dt className="text-xs font-medium text-text-muted uppercase tracking-wider">Email</dt>
                <dd className="mt-0.5 text-sm text-text-primary">{staff.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-muted uppercase tracking-wider">Role</dt>
                <dd className="mt-0.5">
                  <Badge variant={staff.role === 'ADMIN' ? 'info' : 'primary'}>
                    {staff.role}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-muted uppercase tracking-wider">Status</dt>
                <dd className="mt-0.5">
                  <Badge variant={staff.isActive ? 'success' : 'neutral'}>
                    {staff.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-muted uppercase tracking-wider">Member Since</dt>
                <dd className="mt-0.5 text-sm text-text-primary">
                  {new Date(staff.createdAt).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </dd>
              </div>
            </dl>
          </Card>

          {isAdmin && (
            <Card>
              <h2 className="text-lg font-semibold text-text-primary mb-4">
                Password Management
              </h2>

              {tempPassword ? (
                <div className="rounded-md bg-success-light border border-border p-4">
                  <p className="text-sm text-success mb-2">
                    Temporary password generated. Share it securely with the staff member.
                  </p>
                  <div className="rounded bg-surface border border-border px-3 py-2 font-mono text-base text-center text-text-primary">
                    {tempPassword}
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(tempPassword);
                    }}
                    className="mt-2 text-sm text-primary hover:text-primary transition-colors"
                  >
                    Copy Password
                  </button>
                </div>
              ) : (
                <>
                  {passwordError && (
                    <p className="text-sm text-danger mb-2">{passwordError}</p>
                  )}
                  <button
                    onClick={() => setShowResetConfirm(true)}
                    className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-warning hover:bg-warning-light transition-colors"
                  >
                    <KeyRound className="h-4 w-4" />
                    Reset Password
                  </button>
                </>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">Assigned Classes</h2>
            {staff.assignedClassIds.length === 0 ? (
              <p className="text-sm text-text-muted">No classes assigned.</p>
            ) : (
              <ul className="space-y-2">
                {staff.assignedClassIds.map((id) => {
                  const cls = classes.find((c) => c._id === id);
                  return (
                    <li
                      key={id}
                      className="rounded-md border border-border bg-background px-3 py-2 text-sm text-text-primary"
                    >
                      {cls ? cls.name : id}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">Assigned Subjects</h2>
            {staff.assignedSubjectIds.length === 0 ? (
              <p className="text-sm text-text-muted">No subjects assigned.</p>
            ) : (
              <ul className="space-y-2">
                {staff.assignedSubjectIds.map((id) => {
                  const sub = subjects.find((s) => s._id === id);
                  return (
                    <li
                      key={id}
                      className="rounded-md border border-border bg-background px-3 py-2 text-sm text-text-primary"
                    >
                      {sub ? sub.name : id}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {showDeactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="rounded-lg bg-surface p-6 shadow-xl max-w-sm w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warning-light">
                <AlertTriangle className="h-5 w-5 text-warning" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary">
                Deactivate Staff Member
              </h3>
            </div>
            <p className="text-sm text-text-secondary mb-6">
              Are you sure you want to deactivate {staff.firstName} {staff.lastName}?
              They will not be able to log in until an admin reactivates them.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowDeactivateConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDeactivate}
                loading={deactivating}
              >
                {deactivating ? 'Deactivating...' : 'Confirm Deactivate'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="rounded-lg bg-surface p-6 shadow-xl max-w-sm w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warning-light">
                <KeyRound className="h-5 w-5 text-warning" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary">
                Reset Password
              </h3>
            </div>
            <p className="text-sm text-text-secondary mb-6">
              This will generate a new temporary password for{' '}
              {staff.firstName} {staff.lastName}. They will need to use this
              password on their next login.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowResetConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleResetPassword}
                loading={resettingPassword}
              >
                {resettingPassword ? 'Resetting...' : 'Reset Password'}
              </Button>
            </div>
          </div>
        </div>
      )}

      <StaffModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        staff={staff}
        onSaved={() => {
          // Reload staff data after edit
          window.location.reload();
        }}
      />
    </div>
  );
}
