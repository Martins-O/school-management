'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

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
    PRESENT: 'bg-green-100 text-green-800 border-green-300',
    ABSENT: 'bg-red-100 text-red-800 border-red-300',
    LATE: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    EXCUSED: 'bg-blue-100 text-blue-800 border-blue-300',
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Daily Attendance</h1>

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setSuccess(false);
              setSubmitted(false);
            }}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm w-64"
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
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setSuccess(false);
              setSubmitted(false);
            }}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={loadStudents}
          disabled={!classId || loadingStudents}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loadingStudents ? 'Loading...' : 'Load Students'}
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {success && (
        <div className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">
          Attendance recorded successfully for {students.length} student(s).
        </div>
      )}

      {loadingStudents ? (
        <p className="text-gray-500">Loading students...</p>
      ) : students.length > 0 ? (
        <>
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Present</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Absent</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Late</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Excused</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Note</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {students.map((student, index) => (
                  <tr key={student._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{index + 1}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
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
                              : 'border-gray-200 text-gray-400 hover:border-gray-300'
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
                        className="w-full rounded border border-gray-200 px-2 py-1 text-xs disabled:opacity-60 disabled:cursor-not-allowed"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex gap-3">
            {(isAdmin || !submitted) && (
              <button
                onClick={handleSubmit}
                disabled={submitting || students.length === 0}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : submitted ? 'Resubmit (Admin)' : 'Submit Attendance'}

              </button>
            )}
          </div>
        </>
      ) : classId && !loadingStudents ? (
        <p className="text-gray-500">Click &quot;Load Students&quot; to view the class roster.</p>
      ) : null}
    </div>
  );
}
