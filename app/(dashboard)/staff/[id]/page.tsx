'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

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

export default function StaffDetailPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();

  const [staff, setStaff] = useState<StaffDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deactivating, setDeactivating] = useState(false);
  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [tempPassword, setTempPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`/api/staff/${params.id}`);
        const json = await res.json();

        if (!json.success) {
          setError(json.error || 'Failed to load staff');
          return;
        }

        setStaff(json.data.staff);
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
    } catch {
      setPasswordError('Failed to reset password');
    } finally {
      setResettingPassword(false);
    }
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            {staff.firstName} {staff.lastName}
          </h1>
          <p className="text-sm text-text-muted">{staff.email}</p>
        </div>
        <div className="flex gap-3">
          {isAdmin && (
            <>
              <Button
                variant="secondary"
                onClick={() => router.push(`/staff/${staff._id}/edit`)}
              >
                Edit
              </Button>
              {staff.isActive ? (
                <Button
                  variant="danger"
                  onClick={() => setShowDeactivateConfirm(true)}
                >
                  Deactivate
                </Button>
              ) : (
                <Badge variant="danger">Inactive</Badge>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-semibold text-text-primary mb-4">Details</h2>
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Role</dt>
              <dd className="text-sm font-medium text-text-primary capitalize">
                {staff.role.toLowerCase()}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Status</dt>
              <dd>
                <Badge variant={staff.isActive ? 'success' : 'danger'}>
                  {staff.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Member since</dt>
              <dd className="text-sm text-text-primary">
                {new Date(staff.createdAt).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-text-primary mb-4">
            Assigned Classes
          </h2>
          {staff.assignedClassIds.length === 0 ? (
            <p className="text-sm text-text-muted">No classes assigned.</p>
          ) : (
            <p className="text-sm text-text-secondary">
              {staff.assignedClassIds.length} class(es) assigned
            </p>
          )}
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-text-primary mb-4">
            Assigned Subjects
          </h2>
          {staff.assignedSubjectIds.length === 0 ? (
            <p className="text-sm text-text-muted">No subjects assigned.</p>
          ) : (
            <p className="text-sm text-text-secondary">
              {staff.assignedSubjectIds.length} subject(s) assigned
            </p>
          )}
        </Card>

        {isAdmin && (
          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">
              Password Management
            </h2>

            {tempPassword ? (
              <div className="rounded-md bg-success-light border border-border p-4">
                <p className="text-sm text-success mb-2">
                  Temporary password generated. Share it securely with the staff
                  member.
                </p>
                <div className="rounded bg-surface border border-border px-3 py-2 font-mono text-base text-center text-text-primary">
                  {tempPassword}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(tempPassword);
                    setTempPassword('');
                  }}
                  className="mt-2 text-sm text-primary hover:text-primary"
                >
                  Copy & Dismiss
                </button>
              </div>
            ) : (
              <>
                {passwordError && (
                  <p className="text-sm text-danger mb-2">{passwordError}</p>
                )}
                <button
                  onClick={handleResetPassword}
                  disabled={resettingPassword}
                  className="rounded-md border border-border px-4 py-2 text-sm font-medium text-warning hover:bg-warning-light disabled:opacity-50"
                >
                  {resettingPassword ? 'Resetting...' : 'Reset Password'}
                </button>
              </>
            )}
          </Card>
        )}
      </div>

      {showDeactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="rounded-lg bg-surface p-6 shadow-xl max-w-sm w-full">
            <h3 className="text-lg font-semibold text-text-primary mb-2">
              Deactivate Staff Member
            </h3>
            <p className="text-sm text-text-secondary mb-4">
              Are you sure you want to deactivate {staff.firstName} {staff.lastName}?
              They will not be able to log in until reactivated.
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
                disabled={deactivating}
              >
                {deactivating ? 'Deactivating...' : 'Deactivate'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
