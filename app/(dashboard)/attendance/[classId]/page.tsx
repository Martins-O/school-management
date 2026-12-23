'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckSquare,
  Calendar,
  Users,
  History,
  FileText,
  UserCheck,
  UserX,
  Clock,
  HelpCircle,
  Save,
  Printer,
  CheckCircle2,
  CircleAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ErrorAlert } from '@/components/ui/ErrorAlert';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface StudentItem {
  _id: string;
  firstName: string;
  lastName: string;
  studentNumber?: string;
}

interface AttendanceRecord {
  _id: string;
  studentId: string;
  status: AttendanceStatus;
  note?: string;
}

interface ClassInfo {
  _id: string;
  name: string;
  level: string;
}

const ATTENDANCE_TYPES: {
  status: AttendanceStatus;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
  iconClass: string;
}[] = [
  { status: 'PRESENT', label: 'Present', icon: UserCheck, activeClass: 'border-success bg-success/10 text-success', iconClass: 'text-success' },
  { status: 'ABSENT', label: 'Absent', icon: UserX, activeClass: 'border-danger bg-danger/10 text-danger', iconClass: 'text-danger' },
  { status: 'LATE', label: 'Late', icon: Clock, activeClass: 'border-warning bg-warning/10 text-warning', iconClass: 'text-warning' },
  { status: 'EXCUSED', label: 'Excused', icon: HelpCircle, activeClass: 'border-info bg-info/10 text-info', iconClass: 'text-info' },
];

export default function DailyAttendanceSheetPage() {
  const params = useParams();
  const router = useRouter();
  const classId = params.classId as string;

  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [classInfo, setClassInfo] = useState<ClassInfo | null>(null);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitHint, setSubmitHint] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setSubmitError('');
    try {
      const [classRes, studentsRes] = await Promise.all([
        fetch('/api/classes?limit=200'),
        fetch(`/api/classes/${classId}/students`),
      ]);

      const classJson = await classRes.json().catch(() => null);
      const studentsJson = await studentsRes.json().catch(() => null);

      if (!studentsJson) {
        setLoadError(
          `Could not read the class list from the server (HTTP ${studentsRes.status}). The class sheet was not loaded.`
        );
        return;
      }

      if (!studentsRes.ok || !studentsJson.success) {
        setLoadError(
          studentsJson.error ||
            `Could not load the students for this class (HTTP ${studentsRes.status}).`
        );
        return;
      }

      if (classJson?.success) {
        const found = (classJson.data.classes as ClassInfo[]).find((c) => c._id === classId);
        if (found) setClassInfo(found);
      }

      const studentList: StudentItem[] = studentsJson.data.students || [];
      setStudents(studentList);

      const attRes = await fetch(
        `/api/attendance?classId=${classId}&dateFrom=${date}&dateTo=${date}&limit=200`
      );
      const attJson = await attRes.json().catch(() => null);

      if (!attJson) {
        setLoadError(
          `Could not check saved attendance for ${date} (HTTP ${attRes.status}). Reload the page to try again.`
        );
        return;
      }

      if (attJson.success && attJson.data.attendance.length > 0) {
        const existing: Record<string, AttendanceStatus> = {};
        const existingNotes: Record<string, string> = {};
        for (const rec of attJson.data.attendance as AttendanceRecord[]) {
          existing[rec.studentId] = rec.status;
          existingNotes[rec.studentId] = rec.note || '';
        }
        setRecords({ ...defaultsFor(studentList), ...existing });
        setNotes({ ...defaultNotes(studentList), ...existingNotes });
        setSubmitted(true);
      } else {
        setRecords(defaultsFor(studentList));
        setNotes(defaultNotes(studentList));
        setSubmitted(false);
      }
    } catch (err) {
      setLoadError(
        `Could not load the attendance sheet. ${err instanceof Error && err.message ? `Details: ${err.message}` : 'Check your internet connection and reload the page.'}`
      );
    } finally {
      setLoading(false);
    }
  }, [classId, date]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!submitted && students.length > 0) {
      const handler = (e: BeforeUnloadEvent) => {
        e.preventDefault();
      };
      window.addEventListener('beforeunload', handler);
      return () => window.removeEventListener('beforeunload', handler);
    }
  }, [submitted, students.length]);

  function setStatus(studentId: string, status: AttendanceStatus) {
    if (submitted) return;
    setRecords((prev) => ({ ...prev, [studentId]: status }));
  }

  function setNote(studentId: string, note: string) {
    if (submitted) return;
    setNotes((prev) => ({ ...prev, [studentId]: note }));
  }

  function markAllPresent() {
    if (submitted) return;
    setRecords((prev) => ({ ...prev, ...defaultsFor(students) }));
  }

  async function handleSubmit() {
    if (submitted) return;
    setSubmitError('');
    setSubmitHint('');

    const recordsArray = students
      .filter((s) => records[s._id])
      .map((s) => ({
        studentId: s._id,
        status: records[s._id],
        note: (notes[s._id] || '').slice(0, 500),
      }));

    if (recordsArray.length === 0) {
      setSubmitError('No attendance marks were recorded. Open a class that has active students, mark at least one student, then save.');
      setSubmitHint('If the class has no students, add students to the class first.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/attendance/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId, date, records: recordsArray }),
      });

      const json = await res.json().catch(() => null);
      if (!json) {
        setSubmitError(
          `The server returned an unreadable response (HTTP ${res.status}). Attendance was not saved.`
        );
        setSubmitHint('Reload the page and check whether the attendance was saved before you submit again.');
        return;
      }

      if (!res.ok || !json.success) {
        setSubmitError(json.error || `Attendance was not saved (HTTP ${res.status}).`);
        if (res.status === 401) setSubmitHint('Your session expired. Sign in again, then mark attendance again.');
        else if (res.status === 403) setSubmitHint('You do not have permission to record attendance for this class, or attendance is already recorded for this date.');
        else if (res.status === 429) setSubmitHint('Too many requests. Wait one minute, then try again.');
        else setSubmitHint('Review the marks and note text (maximum 500 characters per note), then try again.');
        return;
      }

      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        `Could not reach the server. Attendance was not saved. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim()
      );
      setSubmitHint('Check your internet connection, then click "Save attendance" again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <div className="h-10 w-52 animate-pulse rounded-lg bg-border" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface" />
          ))}
        </div>
        <div className="h-[420px] animate-pulse rounded-3xl bg-surface" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl space-y-5 py-10">
        <button
          onClick={() => router.push('/attendance')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Attendance
        </button>
        <ErrorAlert
          title="Attendance sheet could not load"
          message={loadError}
          hint="Check that the class still exists and that you are assigned to it. Then reload the page."
        />
        <div className="flex gap-3">
          <Button onClick={loadData}>Try again</Button>
          <Button variant="secondary" onClick={() => router.push('/attendance')}>
            Back to Attendance
          </Button>
        </div>
      </div>
    );
  }

  const formattedDate = new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const presentCount = Object.values(records).filter((s) => s === 'PRESENT').length;
  const absentCount = Object.values(records).filter((s) => s === 'ABSENT').length;
  const lateCount = Object.values(records).filter((s) => s === 'LATE').length;
  const excusedCount = Object.values(records).filter((s) => s === 'EXCUSED').length;

  const summaryCards = [
    { label: 'Present', count: presentCount, cls: 'text-success bg-success/10 border-success/20', icon: UserCheck },
    { label: 'Absent', count: absentCount, cls: 'text-danger bg-danger/10 border-danger/20', icon: UserX },
    { label: 'Late', count: lateCount, cls: 'text-warning bg-warning/10 border-warning/20', icon: Clock },
    { label: 'Excused', count: excusedCount, cls: 'text-info bg-info/10 border-info/20', icon: HelpCircle },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-24">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <button
            onClick={() => router.push('/attendance')}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary transition-colors hover:text-primary print:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Attendance
          </button>
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary print:hidden">
              <FileText className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-3xl font-semibold leading-tight text-text-primary">
                Attendance Sheet
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-text-primary">
                  {classInfo?.name ?? 'Class sheet'}
                </span>
                {classInfo && (
                  <Badge variant={classInfo.level === 'PRIMARY' ? 'success' : 'info'}>
                    {classInfo.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                  </Badge>
                )}
                <span className="text-xs text-text-secondary">&middot; {formattedDate}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              type="date"
              value={date}
              max={today}
              aria-label="Attendance date"
              onChange={(e) => {
                setDate(e.target.value);
                setSubmitted(false);
              }}
              className="h-10 cursor-pointer rounded-xl border border-border-strong bg-surface pl-9 pr-3 text-sm font-semibold text-text-primary shadow-xs outline-none transition-colors focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <Button variant="secondary" onClick={() => window.print()} iconLeft={Printer}>
            Print
          </Button>
        </div>
      </div>

      {submitError && (
        <ErrorAlert
          title="Attendance was not saved"
          message={submitError}
          hint={submitHint}
          onDismiss={() => {
            setSubmitError('');
            setSubmitHint('');
          }}
        />
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-2xl border border-border bg-surface p-4 shadow-xs"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                  {card.label}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-text-primary">{card.count}</p>
              </div>
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${card.cls}`}>
                <Icon className="h-5 w-5" />
              </span>
            </div>
          );
        })}
      </div>

      {/* Sheet */}
      <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xs">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-text-primary">
              Student register
            </h2>
            <span className="rounded-full border border-border bg-background px-2 py-0.5 text-xs font-semibold text-text-secondary">
              {students.length} student{students.length === 1 ? '' : 's'}
            </span>
          </div>

          {!submitted && students.length > 0 && (
            <Button variant="secondary" size="sm" onClick={markAllPresent} iconLeft={CheckSquare} className="print:hidden">
              Mark all present
            </Button>
          )}
          {submitted && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-success print:hidden">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved
            </span>
          )}
        </div>

        {students.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-background text-text-muted">
              <Users className="h-6 w-6" />
            </span>
            <p className="text-sm font-bold text-text-secondary">No active students in this class</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-text-muted">
              Add students to this class first, then come back to take attendance.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-border bg-background/70">
                  <th className="w-14 px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                    No.
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                    Student
                  </th>
                  <th className="min-w-[340px] px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                    Note (optional)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {students.map((student, index) => {
                  const currentStatus = records[student._id];
                  return (
                    <tr key={student._id} className="transition-colors hover:bg-background/50">
                      <td className="px-4 py-4 font-mono text-xs font-bold text-text-muted">
                        {String(index + 1).padStart(2, '0')}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-background text-[11px] font-bold text-text-secondary">
                            {student.firstName.charAt(0)}
                            {student.lastName.charAt(0)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-text-primary">
                              {student.firstName} {student.lastName}
                            </p>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                              ID: {student.studentNumber || 'Not assigned'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Attendance for ${student.firstName} ${student.lastName}`}>
                          {ATTENDANCE_TYPES.map((type) => {
                            const isActive = currentStatus === type.status;
                            const Icon = type.icon;
                            return (
                              <button
                                key={type.status}
                                type="button"
                                disabled={submitted}
                                aria-pressed={isActive}
                                onClick={() => setStatus(student._id, type.status)}
                                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                                  isActive
                                    ? type.activeClass
                                    : 'border-border bg-surface text-text-secondary hover:border-border-strong hover:bg-background'
                                } ${submitted ? 'cursor-default' : 'cursor-pointer'}`}
                              >
                                <Icon className={`h-3.5 w-3.5 ${isActive ? '' : 'text-text-muted'}`} />
                                {type.label}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <input
                          type="text"
                          maxLength={500}
                          placeholder={submitted ? 'No note' : 'Add note...'}
                          value={notes[student._id] || ''}
                          onChange={(e) => setNote(student._id, e.target.value)}
                          disabled={submitted}
                          aria-label={`Note for ${student.firstName} ${student.lastName}`}
                          className="h-10 w-full min-w-[160px] rounded-xl border border-border-strong/80 bg-surface px-3 text-xs font-medium text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-background disabled:text-text-muted"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Save bar */}
        {students.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-border bg-background/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-xs text-text-secondary">
              {submitted ? (
                <>
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>
                    Attendance for {formattedDate} is saved. Saved records are locked on this screen.
                  </span>
                </>
              ) : (
                <>
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <span>
                    {students.length} unsaved mark{students.length === 1 ? '' : 's'}. Review the list, then save to
                    record attendance for this date.
                  </span>
                </>
              )}
            </div>

            {!submitted && (
              <Button onClick={handleSubmit} loading={submitting} iconLeft={Save} className="shrink-0 print:hidden">
                {submitting ? 'Saving attendance...' : 'Save attendance'}
              </Button>
            )}
          </div>
        )}
      </div>

      <p className="flex items-center gap-2 text-xs text-text-muted print:hidden">
        <History className="h-3.5 w-3.5" />
        One record per student, class and date. Saving again on the same date updates the existing record.
      </p>
    </div>
  );
}

function defaultsFor(students: StudentItem[]): Record<string, AttendanceStatus> {
  const map: Record<string, AttendanceStatus> = {};
  for (const student of students) map[student._id] = 'PRESENT';
  return map;
}

function defaultNotes(students: StudentItem[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const student of students) map[student._id] = '';
  return map;
}
