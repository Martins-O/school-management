'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/Button';

interface ClassOption {
  _id: string;
  name: string;
  level: string;
}

interface StudentItem {
  _id: string;
  firstName: string;
  lastName: string;
}

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

interface StudentRecord {
  studentId: string;
  status: AttendanceStatus;
  note: string;
}

export default function AttendanceSheetPage() {
  const { data: session } = useSession();

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes?limit=100');
        const json = await res.json();
        if (json.success) {
          setClasses(json.data.classes);
        }
      } catch {
        // non-critical
      }
    }
    loadClasses();
  }, []);

  async function loadStudents() {
    if (!classId) return;
    setLoadingStudents(true);
    setError('');
    setSuccess(false);
    setSubmitted(false);

    try {
      const res = await fetch(`/api/classes/${classId}/students`);
      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to load students');
        return;
      }

      const studentList: StudentItem[] = json.data.students;
      setStudents(studentList);

      const defaultRecords: Record<string, AttendanceStatus> = {};
      const defaultNotes: Record<string, string> = {};
      studentList.forEach((s: StudentItem) => {
        defaultRecords[s._id] = 'PRESENT';
        defaultNotes[s._id] = '';
      });
      setRecords(defaultRecords);
      setNotes(defaultNotes);

      setSubmitted(false);
    } catch {
      setError('Failed to load students');
    } finally {
      setLoadingStudents(false);
    }
  }

  function setStatus(studentId: string, status: AttendanceStatus) {
    setRecords((prev) => ({ ...prev, [studentId]: status }));
  }

  function setNote(studentId: string, note: string) {
    setNotes((prev) => ({ ...prev, [studentId]: note }));
  }

  async function handleSubmit() {
    setError('');
    setSubmitting(true);
    setSuccess(false);

    const recordsArray: StudentRecord[] = students
      .filter((s) => records[s._id])
      .map((s) => ({
        studentId: s._id,
        status: records[s._id],
        note: notes[s._id] || '',
      }));

    try {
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

      setSuccess(true);
      setSubmitted(true);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSubmitting(false);
    }
  }

  const statusColors: Record<AttendanceStatus, string> = {
    PRESENT: 'bg-success-light text-success border-border',
    ABSENT: 'bg-danger-light text-danger border-border',
    LATE: 'bg-warning-light text-warning border-border',
    EXCUSED: 'bg-info-light text-info border-border',
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Daily Attendance</h1>

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setSuccess(false);
              setSubmitted(false);
            }}
            className="rounded-md border border-border px-3 py-2 text-sm w-64 text-text-primary"
          >
            <option value="">Select a class</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setSuccess(false);
              setSubmitted(false);
            }}
            className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
          />
        </div>
        <Button
          onClick={loadStudents}
          disabled={!classId || loadingStudents}
        >
          {loadingStudents ? 'Loading...' : 'Load Students'}
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {success && (
        <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">
          Attendance recorded successfully for {students.length} student(s).
        </div>
      )}

      {loadingStudents ? (
        <p className="text-text-muted">Loading students...</p>
      ) : students.length > 0 ? (
        <>
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-background">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">#</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-text-muted uppercase tracking-wider">Present</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-text-muted uppercase tracking-wider">Absent</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-text-muted uppercase tracking-wider">Late</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-text-muted uppercase tracking-wider">Excused</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-muted uppercase tracking-wider">Note</th>
                </tr>
              </thead>
              <tbody className="bg-surface divide-y divide-border">
                {students.map((student, index) => (
                  <tr key={student._id} className="hover:bg-background">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-text-primary">
                      {student.firstName} {student.lastName}
                    </td>
                    {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as AttendanceStatus[]).map((status) => (
                      <td key={status} className="px-2 py-4 text-center">
                        <button
                          type="button"
                          disabled={submitted && !isAdmin}
                          onClick={() => setStatus(student._id, status)}
                          className={`w-full rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                            records[student._id] === status
                              ? statusColors[status]
                              : 'border-border text-text-muted hover:border-border'
                          } disabled:opacity-60 disabled:cursor-not-allowed`}
                        >
                          {status === 'PRESENT' ? 'P' : status === 'ABSENT' ? 'A' : status === 'LATE' ? 'L' : 'E'}
                        </button>
                      </td>
                    ))}
                    <td className="px-6 py-4">
                      <input
                        type="text"
                        placeholder="Optional note..."
                        value={notes[student._id] || ''}
                        onChange={(e) => setNote(student._id, e.target.value)}
                        disabled={submitted && !isAdmin}
                        className="w-full rounded border border-border px-2 py-1 text-xs disabled:opacity-60 disabled:cursor-not-allowed text-text-primary placeholder-text-muted"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex gap-3">
            {(isAdmin || !submitted) && (
              <Button
                onClick={handleSubmit}
                disabled={submitting || students.length === 0}
              >
                {submitting ? 'Submitting...' : submitted ? 'Resubmit (Admin)' : 'Submit Attendance'}
              </Button>
            )}
          </div>
        </>
      ) : classId && !loadingStudents ? (
        <p className="text-text-muted">Click &quot;Load Students&quot; to view the class roster.</p>
      ) : null}
    </div>
  );
}
