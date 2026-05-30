'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';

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
    return <p className="text-gray-500">Loading staff details...</p>;
  }

  if (error && !staff) {
    return (
      <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
    );
  }

  if (!staff) {
    return <p className="text-gray-500">Staff member not found.</p>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {staff.firstName} {staff.lastName}
          </h1>
          <p className="text-sm text-gray-500">{staff.email}</p>
        </div>
        <div className="flex gap-3">
          {isAdmin && (
            <>
              <button
                onClick={() => router.push(`/dashboard/staff/${staff._id}/edit`)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Edit
              </button>
              {staff.isActive ? (
                <button
                  onClick={() => setShowDeactivateConfirm(true)}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  Deactivate
                </button>
              ) : (
                <span className="inline-flex rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
                  Inactive
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Details</h2>
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Role</dt>
              <dd className="text-sm font-medium text-gray-900 capitalize">
                {staff.role.toLowerCase()}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Status</dt>
              <dd>
                <span
                  className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                    staff.isActive
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {staff.isActive ? 'Active' : 'Inactive'}
                </span>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Member since</dt>
              <dd className="text-sm text-gray-900">
                {new Date(staff.createdAt).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Assigned Classes
          </h2>
          {staff.assignedClassIds.length === 0 ? (
            <p className="text-sm text-gray-500">No classes assigned.</p>
          ) : (
            <p className="text-sm text-gray-700">
              {staff.assignedClassIds.length} class(es) assigned
            </p>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Assigned Subjects
          </h2>
          {staff.assignedSubjectIds.length === 0 ? (
            <p className="text-sm text-gray-500">No subjects assigned.</p>
          ) : (
            <p className="text-sm text-gray-700">
              {staff.assignedSubjectIds.length} subject(s) assigned
            </p>
          )}
        </div>

        {isAdmin && (
          <div className="rounded-lg border border-gray-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Password Management
            </h2>

            {tempPassword ? (
              <div className="rounded-md bg-green-50 border border-green-200 p-4">
                <p className="text-sm text-green-800 mb-2">
                  Temporary password generated. Share it securely with the staff
                  member.
                </p>
                <div className="rounded bg-white border border-green-300 px-3 py-2 font-mono text-base text-center">
                  {tempPassword}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(tempPassword);
                    setTempPassword('');
                  }}
                  className="mt-2 text-sm text-blue-600 hover:text-blue-800"
                >
                  Copy & Dismiss
                </button>
              </div>
            ) : (
              <>
                {passwordError && (
                  <p className="text-sm text-red-600 mb-2">{passwordError}</p>
                )}
                <button
                  onClick={handleResetPassword}
                  disabled={resettingPassword}
                  className="rounded-md border border-orange-300 px-4 py-2 text-sm font-medium text-orange-700 hover:bg-orange-50 disabled:opacity-50"
                >
                  {resettingPassword ? 'Resetting...' : 'Reset Password'}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {showDeactivateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="rounded-lg bg-white p-6 shadow-xl max-w-sm w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Deactivate Staff Member
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to deactivate {staff.firstName} {staff.lastName}?
              They will not be able to log in until reactivated.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeactivateConfirm(false)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeactivate}
                disabled={deactivating}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deactivating ? 'Deactivating...' : 'Deactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
