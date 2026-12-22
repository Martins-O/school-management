'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft,
  AlertTriangle,
  UserX,
  CreditCard,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { IdCardPreviewModal } from '@/components/modules/students/IdCardPreviewModal';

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

interface AttendanceRecord {
  _id: string;
  date: string;
  status: string;
  recordedBy: { firstName: string; lastName: string } | string;
}

interface GradeRecord {
  _id: string;
  subjectId: { _id: string; name: string; code: string };
  score: number;
  maxScore: number;
  term: string;
  academicYear: string;
}

interface FeeRecord {
  _id: string;
  description: string;
  amount: number;
  currency?: string;
  payments?: { amount: number }[];
  dueDate: string;
  status: 'UNPAID' | 'PARTIAL' | 'PAID';
}

/** Total actually paid against an invoice, derived from its payments ledger. */
function paidToDate(fee: FeeRecord): number {
  return (fee.payments ?? []).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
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
  studentNumber?: string;
  photoData?: string;
  status: string;
  guardians: Guardian[];
  createdAt: string;
}

interface ClassOption {
  _id: string;
  name: string;
}

type Tab = 'overview' | 'attendance' | 'grades' | 'fees';

export default function StudentProfilePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null);
  const [termName, setTermName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [gradesLoading, setGradesLoading] = useState(false);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [feesLoading, setFeesLoading] = useState(false);

  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [showIdCard, setShowIdCard] = useState(false);

  const isAdmin = session?.user?.role === 'ADMIN';
  const id = params.id as string;

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const [studentRes, classRes] = await Promise.all([
          fetch(`/api/students/${id}`),
          fetch('/api/classes?limit=200'),
        ]);

        const studentJson = await studentRes.json();
        const classJson = await classRes.json();

        if (!studentJson.success) {
          setError(studentJson.error || 'Failed to load student');
          return;
        }

        setStudent(studentJson.data.student);
        setAttendanceSummary(studentJson.data.attendanceSummary || null);
        setTermName(studentJson.data.term || '');
        if (classJson.success) setClasses(classJson.data.classes ?? []);
      } catch {
        setError('Failed to load student');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  useEffect(() => {
    if (!student) return;

    if (activeTab === 'attendance') {
      setAttendanceLoading(true);
      fetch(`/api/attendance?studentId=${id}&limit=50`)
        .then((r) => r.json())
        .then((json) => {
          if (json.success) setAttendanceRecords(json.data.attendance ?? json.data.records ?? []);
        })
        .catch(() => setError('Failed to load attendance'))
        .finally(() => setAttendanceLoading(false));
    }

    if (activeTab === 'grades') {
      setGradesLoading(true);
      fetch(`/api/academic/grades?studentId=${id}&limit=50`)
        .then((r) => r.json())
        .then((json) => {
          if (json.success) setGrades(json.data.grades ?? []);
        })
        .catch(() => setError('Failed to load grades'))
        .finally(() => setGradesLoading(false));
    }

    if (activeTab === 'fees' && isAdmin) {
      setFeesLoading(true);
      fetch(`/api/finance/fees?studentId=${id}&limit=50`)
        .then((r) => r.json())
        .then((json) => {
          if (json.success) setFees(json.data.fees ?? []);
        })
        .catch(() => setError('Failed to load fee records'))
        .finally(() => setFeesLoading(false));
    }
  }, [activeTab, student, id, isAdmin]);

  async function handleWithdraw() {
    setWithdrawing(true);
    setError('');

    try {
      const res = await fetch(`/api/students/${id}/withdraw`, { method: 'POST' });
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

  function getInitials(first: string, last: string) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }

  function getClassName(classId: string) {
    return classes.find((c) => c._id === classId)?.name || classId.slice(-6);
  }

  function statusBadgeVariant(status: string): 'success' | 'danger' | 'info' | 'warning' | 'neutral' {
    if (status === 'ACTIVE') return 'success';
    if (status === 'WITHDRAWN') return 'danger';
    if (status === 'GRADUATED') return 'info';
    return 'neutral';
  }

  function levelBadgeVariant(level: string): 'success' | 'info' {
    return level === 'PRIMARY' ? 'success' : 'info';
  }

  function attendanceStatusVariant(status: string): 'success' | 'danger' | 'warning' | 'info' {
    if (status === 'PRESENT') return 'success';
    if (status === 'ABSENT') return 'danger';
    if (status === 'LATE') return 'warning';
    return 'info';
  }

  function feeStatusVariant(status: string): 'success' | 'warning' | 'danger' | 'neutral' {
    if (status === 'PAID') return 'success';
    if (status === 'PARTIAL') return 'warning';
    if (status === 'UNPAID') return 'danger';
    return 'neutral';
  }

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function getRecordedByName(record: AttendanceRecord): string {
    if (typeof record.recordedBy === 'object' && record.recordedBy) {
      return `${record.recordedBy.firstName} ${record.recordedBy.lastName}`;
    }
    return '—';
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'attendance', label: 'Attendance' },
    { key: 'grades', label: 'Grades' },
    ...(isAdmin ? [{ key: 'fees' as Tab, label: 'Fees' }] : []),
  ];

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
      {/* Back + Breadcrumb */}
      <div className="mb-6">
        <button
          onClick={() => router.push('/students')}
          className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Students</span>
        </button>
      </div>

      {/* Profile Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-xl font-bold text-primary overflow-hidden">
            {student.photoData ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={student.photoData} alt={student.firstName} className="h-full w-full object-cover" />
            ) : (
              getInitials(student.firstName, student.lastName)
            )}
          </div>
          <div>
            <h1
              className="text-2xl font-semibold text-text-primary"
              style={{ fontFamily: 'var(--font-dm-serif-display)' }}
            >
              {student.firstName} {student.lastName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Badge variant={levelBadgeVariant(student.level)}>
                {student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
              </Badge>
              <Badge variant="neutral">{getClassName(student.classId)}</Badge>
              <Badge variant={statusBadgeVariant(student.status)}>
                {student.status}
              </Badge>
            </div>
          </div>
        </div>
        {isAdmin && (
          <div className="flex gap-3">
            <Button
              variant="secondary"
              onClick={() => setShowIdCard(true)}
            >
              <CreditCard className="h-4 w-4 mr-2" />
              ID Card
            </Button>
            <Button
              variant="secondary"
              onClick={() => router.push(`/students/${student._id}/edit`)}
            >
              Edit
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {/* Tab Navigation */}
      <div className="mb-6 border-b border-border">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-text-muted hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">Personal Details</h2>
            <dl className="space-y-3">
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
                <dd className="text-sm text-text-primary">
                  {student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-text-muted">Status</dt>
                <dd>
                  <Badge variant={statusBadgeVariant(student.status)}>{student.status}</Badge>
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">Academic Info</h2>
            <dl className="space-y-3">
              <div className="flex justify-between">
                <dt className="text-sm text-text-muted">Class</dt>
                <dd className="text-sm font-medium text-text-primary">
                  {getClassName(student.classId)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-text-muted">Enrolled</dt>
                <dd className="text-sm text-text-primary">{formatDate(student.enrollmentDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-text-muted">Student ID</dt>
                <dd className="text-sm font-mono text-text-muted">{student.studentNumber || student._id.slice(-8)}</dd>
              </div>
            </dl>
          </Card>

          <Card className="md:col-span-2">
            <h2 className="text-lg font-semibold text-text-primary mb-4">
              Guardian Contacts
            </h2>
            {student.guardians.length === 0 ? (
              <p className="text-sm text-text-muted">No guardians on record.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {student.guardians.map((g, i) => (
                  <div
                    key={i}
                    className="rounded-md border border-border bg-background p-4"
                  >
                    <p className="text-sm font-semibold text-text-primary">{g.name}</p>
                    <p className="text-xs text-text-muted mt-0.5">{g.relationship}</p>
                    <p className="text-xs text-text-muted mt-1">{g.phone}</p>
                    <p className="text-xs text-text-muted">{g.email}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Attendance Tab */}
      {activeTab === 'attendance' && (
        <div>
          <Card className="mb-6">
            <h2 className="text-lg font-semibold text-text-primary mb-4">
              Attendance Summary {termName && <span className="text-text-muted text-sm font-normal">&mdash; {termName}</span>}
            </h2>
            {attendanceSummary ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div className="rounded-md bg-success-light border border-success/20 p-3 text-center">
                  <p className="text-2xl font-bold text-success">{attendanceSummary.present}</p>
                  <p className="text-xs text-success mt-1">Present</p>
                </div>
                <div className="rounded-md bg-danger-light border border-danger/20 p-3 text-center">
                  <p className="text-2xl font-bold text-danger">{attendanceSummary.absent}</p>
                  <p className="text-xs text-danger mt-1">Absent</p>
                </div>
                <div className="rounded-md bg-warning-light border border-warning/20 p-3 text-center">
                  <p className="text-2xl font-bold text-warning">{attendanceSummary.late}</p>
                  <p className="text-xs text-warning mt-1">Late</p>
                </div>
                <div className="rounded-md bg-info-light border border-info/20 p-3 text-center">
                  <p className="text-2xl font-bold text-info">{attendanceSummary.excused}</p>
                  <p className="text-xs text-info mt-1">Excused</p>
                </div>
                <div className="rounded-md bg-background border border-border p-3 text-center">
                  <p className="text-2xl font-bold text-text-secondary">{attendanceSummary.total}</p>
                  <p className="text-xs text-text-secondary mt-1">Total Days</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-text-muted">No attendance data for the current term.</p>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">Attendance Records</h2>
            {attendanceLoading ? (
              <LoadingSkeleton lines={4} />
            ) : attendanceRecords.length === 0 ? (
              <p className="text-sm text-text-muted">No attendance records found.</p>
            ) : (
              <div className="space-y-2">
                {attendanceRecords.map((record) => (
                  <div
                    key={record._id}
                    className="flex items-center justify-between rounded-md border border-border px-4 py-2.5"
                  >
                    <span className="text-sm text-text-primary">
                      {formatDate(record.date)}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-text-muted">
                        {getRecordedByName(record)}
                      </span>
                      <Badge variant={attendanceStatusVariant(record.status)}>
                        {record.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Grades Tab */}
      {activeTab === 'grades' && (
        <Card>
          <h2 className="text-lg font-semibold text-text-primary mb-4">Grades</h2>
          {gradesLoading ? (
            <LoadingSkeleton lines={4} />
          ) : grades.length === 0 ? (
            <p className="text-sm text-text-muted">No grades recorded yet.</p>
          ) : (
            (() => {
              const grouped: Record<string, GradeRecord[]> = {};
              for (const g of grades) {
                const key = `${g.term} — ${g.academicYear}`;
                if (!grouped[key]) grouped[key] = [];
                grouped[key].push(g);
              }

              return Object.entries(grouped).map(([label, records]) => (
                <div key={label} className="mb-6 last:mb-0">
                  <h3 className="text-sm font-semibold text-text-primary mb-3">{label}</h3>
                  <div className="space-y-1">
                    {records.map((g) => {
                      const pct = g.maxScore > 0 ? Math.round((g.score / g.maxScore) * 100) : 0;
                      return (
                        <div
                          key={g._id}
                          className="flex items-center justify-between rounded-md border border-border px-4 py-2.5"
                        >
                          <span className="text-sm font-medium text-text-primary">
                            {typeof g.subjectId === 'object' ? g.subjectId.name : g.subjectId}
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-sm text-text-muted">
                              {g.score}/{g.maxScore}
                            </span>
                            <span
                              className={`text-sm font-semibold ${
                                pct >= 70
                                  ? 'text-success'
                                  : pct >= 50
                                    ? 'text-warning'
                                    : 'text-danger'
                              }`}
                            >
                              {pct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ));
            })()
          )}
        </Card>
      )}

      {/* Fees Tab */}
      {activeTab === 'fees' && (
        <div className="space-y-6">
          {feesLoading ? (
            <LoadingSkeleton lines={4} />
          ) : fees.length === 0 ? (
            <Card>
              <p className="text-sm text-text-muted">No fee records found.</p>
            </Card>
          ) : (
            <>
              {(() => {
                // Outstanding is amount MINUS what has actually been paid.
                // Summing `f.amount` for every non-PAID fee counted a partially
                // paid invoice at its full value, overstating the balance.
                const outstandingTotal = fees
                  .filter((f) => f.status !== 'PAID')
                  .reduce(
                    (sum, f) => sum + Math.max(0, f.amount - paidToDate(f)),
                    0
                  );
                // AGENTS.md §12.1: every fee in a school shares one currency,
                // inherited from School.currency. This page previously hardcoded
                // '$', which mis-stated balances for GBP/NGN tenants.
                const currency = fees.find((f) => f.currency)?.currency ?? 'GBP';
                return outstandingTotal > 0 ? (
                  <Card className="border-warning">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-text-primary">
                        Total Outstanding
                      </span>
                      <span className="text-xl font-bold text-warning">
                        {currency} {outstandingTotal.toFixed(2)}
                      </span>
                    </div>
                  </Card>
                ) : null;
              })()}

              <Card>
                <h2 className="text-lg font-semibold text-text-primary mb-4">
                  Invoices
                </h2>
                <div className="space-y-2">
                  {fees.map((fee) => (
                    <div
                      key={fee._id}
                      className="flex items-center justify-between rounded-md border border-border px-4 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium text-text-primary">
                          {fee.description}
                        </p>
                        <p className="text-xs text-text-muted">
                          Due {formatDate(fee.dueDate)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold text-text-primary">
                          {fee.currency ?? 'GBP'} {fee.amount.toFixed(2)}
                        </span>
                        <Badge variant={feeStatusVariant(fee.status)}>
                          {fee.status === 'UNPAID'
                            ? 'Unpaid'
                            : fee.status === 'PARTIAL'
                              ? 'Partial'
                              : 'Paid'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* Withdraw Button */}
      {isAdmin && student.status === 'ACTIVE' && (
        <div className="mt-8 flex justify-end">
          <Button
            variant="danger"
            onClick={() => setShowWithdrawConfirm(true)}
          >
            <UserX className="h-4 w-4" />
            Withdraw Student
          </Button>
        </div>
      )}

      {/* Withdraw Confirmation Modal */}
      {showWithdrawConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="rounded-lg bg-surface p-6 shadow-xl max-w-sm w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-warning-light">
                <AlertTriangle className="h-5 w-5 text-warning" />
              </div>
              <h3 className="text-lg font-semibold text-text-primary">
                Withdraw Student
              </h3>
            </div>
            <p className="text-sm text-text-secondary mb-6">
              Are you sure you want to withdraw {student.firstName} {student.lastName}?
              They will be marked as withdrawn and will no longer appear in active
              class lists. This action can be reversed.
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
                onClick={handleWithdraw}
                loading={withdrawing}
              >
                {withdrawing ? 'Withdrawing...' : 'Confirm Withdraw'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ID Card Modal */}
      {showIdCard && student && (
        <IdCardPreviewModal
          studentId={student._id}
          studentNumber={student.studentNumber || student._id.slice(-8).toUpperCase()}
          studentName={`${student.firstName} ${student.lastName}`}
          onClose={() => setShowIdCard(false)}
        />
      )}
    </div>
  );
}
