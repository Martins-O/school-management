'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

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

  function statusBadgeVariant(status: string): 'success' | 'danger' | 'info' | 'warning' | 'neutral' {
    if (status === 'ACTIVE') return 'success';
    if (status === 'WITHDRAWN') return 'danger';
    if (status === 'GRADUATED') return 'info';
    return 'neutral';
  }

  if (loading) {
    return <LoadingSkeleton lines={4} />;
  }

  if (error && !student) {
    return (
      <div className="rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
    );
  }

  if (!student) {
    return <p className="text-text-muted">Student not found.</p>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">
            {student.firstName} {student.lastName}
          </h1>
          <p className="text-sm text-text-muted capitalize">{student.gender.toLowerCase()} &middot; {student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</p>
        </div>
        <div className="flex gap-3">
          {isAdmin && (
            <>
              <Button
                variant="secondary"
                onClick={() => router.push(`/students/${student._id}/edit`)}
              >
                Edit
              </Button>
              {student.status === 'ACTIVE' && (
                <Button
                  variant="danger"
                  onClick={() => setShowWithdrawConfirm(true)}
                >
                  Withdraw
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {attendanceSummary && (
        <Card className="mb-6">
          <h2 className="text-lg font-semibold text-text-primary mb-4">
            Attendance &mdash; {termName}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="rounded-md bg-success-light border border-green-200 p-3 text-center">
              <p className="text-2xl font-bold text-success">{attendanceSummary.present}</p>
              <p className="text-xs text-success mt-1">Present</p>
            </div>
            <div className="rounded-md bg-danger-light border border-red-200 p-3 text-center">
              <p className="text-2xl font-bold text-danger">{attendanceSummary.absent}</p>
              <p className="text-xs text-danger mt-1">Absent</p>
            </div>
            <div className="rounded-md bg-warning-light border border-yellow-200 p-3 text-center">
              <p className="text-2xl font-bold text-warning">{attendanceSummary.late}</p>
              <p className="text-xs text-warning mt-1">Late</p>
            </div>
            <div className="rounded-md bg-info-light border border-blue-200 p-3 text-center">
              <p className="text-2xl font-bold text-primary">{attendanceSummary.excused}</p>
              <p className="text-xs text-primary mt-1">Excused</p>
            </div>
            <div className="rounded-md bg-background border border-border p-3 text-center">
              <p className="text-2xl font-bold text-text-secondary">{attendanceSummary.total}</p>
              <p className="text-xs text-text-secondary mt-1">Total Days</p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h2 className="text-lg font-semibold text-text-primary mb-4">Personal Details</h2>
          <dl className="space-y-3">
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Status</dt>
              <dd>
                <Badge variant={statusBadgeVariant(student.status)}>{student.status}</Badge>
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Date of Birth</dt>
              <dd className="text-sm text-text-primary">{formatDate(student.dateOfBirth)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Gender</dt>
              <dd className="text-sm text-text-primary capitalize">{student.gender.toLowerCase()}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Level</dt>
              <dd className="text-sm text-text-primary">{student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Class ID</dt>
              <dd className="text-sm text-text-primary font-mono">{student.classId}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-sm text-text-muted">Enrolled</dt>
              <dd className="text-sm text-text-primary">{formatDate(student.enrollmentDate)}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-text-primary mb-4">Guardians</h2>
          {student.guardians.length === 0 ? (
            <p className="text-sm text-text-muted">No guardians on record.</p>
          ) : (
            <div className="space-y-4">
              {student.guardians.map((g, i) => (
                <div key={i} className="border-b border-border pb-3 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-text-primary">{g.name}</p>
                  <p className="text-xs text-text-muted">{g.relationship}</p>
                  <p className="text-xs text-text-muted">{g.phone}</p>
                  <p className="text-xs text-text-muted">{g.email}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {showWithdrawConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="rounded-lg bg-surface p-6 shadow-xl max-w-sm w-full">
            <h3 className="text-lg font-semibold text-text-primary mb-2">
              Withdraw Student
            </h3>
            <p className="text-sm text-text-secondary mb-4">
              Are you sure you want to withdraw {student.firstName} {student.lastName}?
              This will mark them as withdrawn. This action can be reversed by updating
              their status.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => setShowWithdrawConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={withdrawing}
                disabled={withdrawing}
                onClick={handleWithdraw}
              >
                {withdrawing ? 'Withdrawing...' : 'Withdraw'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
