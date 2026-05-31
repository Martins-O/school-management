'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckSquare } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface StudentItem {
  _id: string;
  firstName: string;
  lastName: string;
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

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: 'P',
  ABSENT: 'A',
  LATE: 'L',
  EXCUSED: 'E',
};

const STATUS_COLORS: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-success text-white border-success',
  ABSENT: 'bg-danger text-white border-danger',
  LATE: 'bg-warning text-white border-warning',
  EXCUSED: 'bg-info text-white border-info',
};

const STATUS_INACTIVE_COLORS: Record<AttendanceStatus, string> = {
  PRESENT: 'border-success text-success bg-success-light',
  ABSENT: 'border-danger text-danger bg-danger-light',
  LATE: 'border-warning text-warning bg-warning-light',
  EXCUSED: 'border-info text-info bg-info-light',
};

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
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [classRes, studentsRes] = await Promise.all([
        fetch(`/api/classes?limit=200`),
        fetch(`/api/classes/${classId}/students`),
      ]);

      const classJson = await classRes.json();
      const studentsJson = await studentsRes.json();

      if (!studentsJson.success) {
        setError(studentsJson.error || 'Failed to load students');
        return;
      }

      if (classJson.success) {
        const found = (classJson.data.classes as ClassInfo[]).find((c) => c._id === classId);
        if (found) setClassInfo(found);
      }

      const studentList: StudentItem[] = studentsJson.data.students || [];
      setStudents(studentList);

      const attRes = await fetch(`/api/attendance?classId=${classId}&dateFrom=${date}&dateTo=${date}&limit=200`);
      const attJson = await attRes.json();

      if (attJson.success && attJson.data.attendance.length > 0) {
        const existing: Record<string, AttendanceStatus> = {};
        const existingNotes: Record<string, string> = {};
        for (const rec of attJson.data.attendance as AttendanceRecord[]) {
          existing[rec.studentId] = rec.status;
          existingNotes[rec.studentId] = rec.note || '';
        }
        setRecords(existing);
        setNotes(existingNotes);
        setSubmitted(true);
      } else {
        const defaults: Record<string, AttendanceStatus> = {};
        const defaultNotes: Record<string, string> = {};
        studentList.forEach((s) => {
          defaults[s._id] = 'PRESENT';
          defaultNotes[s._id] = '';
        });
        setRecords(defaults);
        setNotes(defaultNotes);
        setSubmitted(false);
      }
    } catch {
      setError('Failed to load data');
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
    const allPresent: Record<string, AttendanceStatus> = {};
    students.forEach((s) => { allPresent[s._id] = 'PRESENT'; });
    setRecords((prev) => ({ ...prev, ...allPresent }));
  }

  async function handleSubmit() {
    setError('');
    setSubmitting(true);
    try {
      const recordsArray = students
        .filter((s) => records[s._id])
        .map((s) => ({
          studentId: s._id,
          status: records[s._id],
          note: notes[s._id] || '',
        }));

      const res = await fetch('/api/attendance/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId, date, records: recordsArray }),
      });

      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to submit attendance');
        return;
      }

      setSubmitted(true);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div>
        <div className="mb-6">
          <LoadingSkeleton lines={2} />
        </div>
        <Card>
          <LoadingSkeleton lines={6} />
        </Card>
      </div>
    );
  }

  if (error && !classInfo) {
    return (
      <div>
        <Button variant="ghost" onClick={() => router.push('/attendance')}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Attendance
        </Button>
        <Card className="mt-4">
          <p className="text-sm text-danger">{error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <Button variant="ghost" size="sm" onClick={() => router.push('/attendance')}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Attendance
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-text-primary">
            {classInfo?.name || 'Class'}
          </h1>
          {classInfo && (
            <Badge variant={classInfo.level === 'PRIMARY' ? 'success' : 'info'}>{classInfo.level}</Badge>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Date</label>
            <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => {
                setDate(e.target.value);
                setSubmitted(false);
              }}
              className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
            />
          </div>
          {!submitted && (
            <Button variant="secondary" size="sm" onClick={markAllPresent}>
              <CheckSquare className="h-4 w-4" /> Mark All Present
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {submitted && (
        <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">
          Attendance recorded for {students.length} student(s) on {new Date(date).toLocaleDateString()}.
        </div>
      )}

      <Card padding={false}>
        {students.length === 0 ? (
          <div className="p-6 text-center text-sm text-text-muted">No students enrolled in this class.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-background">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">P</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">A</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">L</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-text-secondary uppercase tracking-wider">E</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {students.map((student, index) => {
                  const currentStatus = records[student._id];
                  return (
                    <tr key={student._id} className="hover:bg-background">
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-text-muted">{index + 1}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-text-primary">
                        {student.firstName} {student.lastName}
                      </td>
                      {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as AttendanceStatus[]).map((status) => (
                        <td key={status} className="px-1 py-3 text-center">
                          <button
                            type="button"
                            disabled={submitted}
                            onClick={() => setStatus(student._id, status)}
                            className={`w-10 h-8 rounded-md border text-sm font-bold transition-all ${
                              currentStatus === status
                                ? STATUS_COLORS[status]
                                : 'border-border text-text-muted hover:border-border hover:bg-background'
                            } disabled:cursor-default disabled:opacity-100 ${
                              submitted && currentStatus === status
                                ? STATUS_INACTIVE_COLORS[status]
                                : ''
                            } ${submitted ? 'opacity-70' : ''}`}
                          >
                            {STATUS_LABELS[status]}
                          </button>
                        </td>
                      ))}
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          placeholder="Note..."
                          value={notes[student._id] || ''}
                          onChange={(e) => setNote(student._id, e.target.value)}
                          disabled={submitted}
                          className="w-full min-w-[100px] rounded border border-border px-2 py-1 text-xs disabled:opacity-60 disabled:cursor-default text-text-primary placeholder-text-muted"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-4 flex gap-3">
        {!submitted && students.length > 0 && (
          <Button onClick={handleSubmit} loading={submitting}>
            {submitting ? 'Submitting...' : 'Submit Attendance'}
          </Button>
        )}
      </div>
    </div>
  );
}
