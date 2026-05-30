'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';

interface Guardian {
  name: string;
  relationship: string;
  phone: string;
  email: string;
}

interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

interface StudentDetail {
  _id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  level: string;
  classId: string;
  enrollmentDate: string;
  status: string;
  guardians: Guardian[];
  createdAt: string;
}

export default function StudentDetailPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null);
  const [termName, setTermName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`/api/students/${params.id}`);
        const json = await res.json();

        if (!json.success) {
          setError(json.error || 'Failed to load student');
          return;
        }

        setStudent(json.data.student);
        setAttendanceSummary(json.data.attendanceSummary || null);
        setTermName(json.data.term || '');
      } catch {
        setError('Failed to load student');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id]);

  async function handleWithdraw() {
    setWithdrawing(true);
    setError('');

    try {
      const res = await fetch(`/api/students/${params.id}/withdraw`, { method: 'POST' });
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to withdraw student');
        return;
      }

      setStudent(json.data.student);
      setShowWithdrawConfirm(false);
    } catch {
      setError('Failed to withdraw student');
    } finally {
      setWithdrawing(false);
    }
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString();
  }

  if (loading) {
    return <p className="text-gray-500">Loading student details...</p>;
  }

  if (error && !student) {
    return (
      <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
    );
  }

  if (!student) {
    return <p className="text-gray-500">Student not found.</p>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {student.firstName} {student.lastName}
          </h1>
          <p className="text-sm text-gray-500 capitalize">{student.gender.toLowerCase()} &middot; {student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</p>
        </div>
        <div className="flex gap-3">
          {isAdmin && (
            <>
              <button
                onClick={() => router.push(`/dashboard/students/${student._id}/edit`)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Edit
              </button>
              {student.status === 'ACTIVE' && (
                <button
                  onClick={() => setShowWithdrawConfirm(true)}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  Withdraw
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {attendanceSummary && (
        <div className="mb-6 rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Attendance &mdash; {termName}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="rounded-md bg-green-50 border border-green-200 p-3 text-center">
              <p className="text-2xl font-bold text-green-700">{attendanceSummary.present}</p>
              <p className="text-xs text-green-600 mt-1">Present</p>
            </div>
            <div className="rounded-md bg-red-50 border border-red-200 p-3 text-center">
              <p className="text-2xl font-bold text-red-700">{attendanceSummary.absent}</p>
              <p className="text-xs text-red-600 mt-1">Absent</p>
            </div>
            <div className="rounded-md bg-yellow-50 border border-yellow-200 p-3 text-center">
              <p className="text-2xl font-bold text-yellow-700">{attendanceSummary.late}</p>
              <p className="text-xs text-yellow-600 mt-1">Late</p>
            </div>
            <div className="rounded-md bg-blue-50 border border-blue-200 p-3 text-center">
              <p className="text-2xl font-bold text-blue-700">{attendanceSummary.excused}</p>
              <p className="text-xs text-blue-600 mt-1">Excused</p>
            </div>
            <div className="rounded-md bg-gray-50 border border-gray-200 p-3 text-center">
              <p className="text-2xl font-bold text-gray-700">{attendanceSummary.total}</p>
              <p className="text-xs text-gray-600 mt-1">Total Days</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Personal Details</h2>
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Status</dt>
              <dd>
                <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                  student.status === 'ACTIVE' ? 'bg-green-100 text-green-800' :
                  student.status === 'WITHDRAWN' ? 'bg-red-100 text-red-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {student.status}
                </span>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Date of Birth</dt>
              <dd className="text-sm text-gray-900">{formatDate(student.dateOfBirth)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Gender</dt>
              <dd className="text-sm text-gray-900 capitalize">{student.gender.toLowerCase()}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Level</dt>
              <dd className="text-sm text-gray-900">{student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Class ID</dt>
              <dd className="text-sm text-gray-900 font-mono">{student.classId}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Enrolled</dt>
              <dd className="text-sm text-gray-900">{formatDate(student.enrollmentDate)}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Guardians</h2>
          {student.guardians.length === 0 ? (
            <p className="text-sm text-gray-500">No guardians on record.</p>
          ) : (
            <div className="space-y-4">
              {student.guardians.map((g, i) => (
                <div key={i} className="border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                  <p className="text-sm font-medium text-gray-900">{g.name}</p>
                  <p className="text-xs text-gray-500">{g.relationship}</p>
                  <p className="text-xs text-gray-500">{g.phone}</p>
                  <p className="text-xs text-gray-500">{g.email}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showWithdrawConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="rounded-lg bg-white p-6 shadow-xl max-w-sm w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Withdraw Student
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to withdraw {student.firstName} {student.lastName}?
              This will mark them as withdrawn. This action can be reversed by updating
              their status.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowWithdrawConfirm(false)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleWithdraw}
                disabled={withdrawing}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {withdrawing ? 'Withdrawing...' : 'Withdraw'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
