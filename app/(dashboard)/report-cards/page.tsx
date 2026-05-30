'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

interface ClassOption {
  _id: string;
  name: string;
}

interface StudentOption {
  _id: string;
  firstName: string;
  lastName: string;
}

interface GradeEntry {
  subjectName: string;
  subjectCode: string;
  score: number;
  maxScore: number;
  percentage: number;
  letterGrade: string;
}

interface AttendanceSummary {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

interface ReportCardData {
  school: { name: string; address: string };
  student: {
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    level: string;
    status: string;
  };
  className: string;
  classTeacher: string;
  term: string;
  academicYear: string;
  grades: GradeEntry[];
  attendance: AttendanceSummary | null;
}

export default function ReportCardsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<ReportCardData | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes?limit=100');
        const json = await res.json();
        if (json.success) setClasses(json.data.classes);
      } catch {
        // non-critical
      }
    }
    loadClasses();
  }, []);

  const loadStudents = useCallback(async () => {
    if (!selectedClass) return;
    try {
      const res = await fetch(`/api/classes/${selectedClass}/students`);
      const json = await res.json();
      if (json.success) {
        const active = (json.data.students || []).filter(
          (s: { status: string }) => s.status !== 'WITHDRAWN'
        );
        setStudents(active);
      }
    } catch {
      // non-critical
    }
  }, [selectedClass]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  async function loadReportCard() {
    if (!selectedStudent || !term || !academicYear) return;
    setLoading(true);
    setError('');
    setData(null);

    try {
      const res = await fetch(
        `/api/report-cards/${selectedStudent}?term=${encodeURIComponent(term)}&academicYear=${encodeURIComponent(academicYear)}`
      );
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to load report card');
        return;
      }
      setData(json.data.reportCard);
    } catch {
      setError('Failed to load report card');
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    if (!selectedStudent || !term || !academicYear) return;
    setExporting(true);
    try {
      const res = await fetch(
        `/api/report-cards/${selectedStudent}/export?term=${encodeURIComponent(term)}&academicYear=${encodeURIComponent(academicYear)}`,
        { method: 'POST' }
      );
      if (!res.ok) {
        setError('Failed to export PDF');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-card-${data?.student.firstName.toLowerCase()}-${data?.student.lastName.toLowerCase()}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to export PDF');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Report Cards</h1>
        <div className="flex gap-2">
          {isAdmin && (
            <Button
              variant="secondary"
              onClick={() => router.push('/report-cards/template')}
            >
              Edit Template
            </Button>
          )}
          {isAdmin && (
            <Button
              variant="secondary"
              onClick={() => router.push('/report-cards/bulk')}
            >
              Bulk Export
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <div className="mb-6 flex flex-wrap gap-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
          <select
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value);
              setSelectedStudent('');
              setData(null);
            }}
            className="rounded-md border border-border px-3 py-2 text-sm"
          >
            <option value="">Select class</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Student</label>
          <select
            value={selectedStudent}
            onChange={(e) => {
              setSelectedStudent(e.target.value);
              setData(null);
            }}
            className="rounded-md border border-border px-3 py-2 text-sm"
          >
            <option value="">Select student</option>
            {students.map((s) => (
              <option key={s._id} value={s._id}>{s.firstName} {s.lastName}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Term</label>
          <input
            type="text"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="rounded-md border border-border px-3 py-2 text-sm w-28"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Academic Year</label>
          <input
            type="text"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="rounded-md border border-border px-3 py-2 text-sm w-28"
          />
        </div>
        <div className="flex items-end">
          <Button
            onClick={loadReportCard}
            disabled={!selectedStudent || loading}
            loading={loading}
          >
            {loading ? 'Loading...' : 'View Report Card'}
          </Button>
        </div>
      </div>

      {data && (
        <div className="rounded-lg border border-border bg-surface p-8 max-w-3xl">
          <div className="text-center border-b border-border pb-4 mb-6">
            <h2 className="text-xl font-bold text-primary">{data.school.name}</h2>
            <p className="text-sm text-text-muted">{data.school.address}</p>
            <h3 className="mt-2 text-lg font-semibold">{data.term} — {data.academicYear}</h3>
          </div>

          <div className="flex justify-between bg-background rounded p-4 mb-6 text-sm">
            <div>
              <p><span className="font-semibold">Student:</span> {data.student.firstName} {data.student.lastName}</p>
              <p><span className="font-semibold">Class:</span> {data.className}</p>
              <p><span className="font-semibold">Level:</span> {data.student.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</p>
            </div>
            <div className="text-right">
              <p><span className="font-semibold">DOB:</span> {data.student.dateOfBirth}</p>
              <p><span className="font-semibold">Gender:</span> {data.student.gender.toLowerCase()}</p>
              <p><span className="font-semibold">Class Teacher:</span> {data.classTeacher || 'N/A'}</p>
            </div>
          </div>

          <h3 className="text-base font-semibold border-b-2 border-border pb-1 mb-2">Academic Performance</h3>

          <table className="w-full border-collapse text-sm mb-6">
            <thead>
              <tr className="bg-primary text-white">
                <th className="p-2 text-left">Subject</th>
                <th className="p-2 text-center">Score</th>
                <th className="p-2 text-center">Grade</th>
                <th className="p-2 text-left">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {data.grades.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-text-muted">No grades recorded.</td>
                </tr>
              ) : (
                data.grades.map((g, i) => (
                  <tr key={i} className="border-b border-border">
                    <td className="p-2">{g.subjectName} ({g.subjectCode})</td>
                    <td className="p-2 text-center">{g.score} / {g.maxScore} ({g.percentage}%)</td>
                    <td className="p-2 text-center font-bold">{g.letterGrade}</td>
                    <td className="p-2"></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {data.attendance && (
            <div className="mb-6">
              <h3 className="text-base font-semibold border-b-2 border-border pb-1 mb-2">Attendance Summary</h3>
              <table className="w-full border-collapse text-sm">
                <tbody>
                  <tr>
                    <td className="p-2 border border-border bg-background font-semibold">Present</td>
                    <td className="p-2 border border-border text-center">{data.attendance.present}</td>
                    <td className="p-2 border border-border bg-background font-semibold">Absent</td>
                    <td className="p-2 border border-border text-center">{data.attendance.absent}</td>
                    <td className="p-2 border border-border bg-background font-semibold">Late</td>
                    <td className="p-2 border border-border text-center">{data.attendance.late}</td>
                    <td className="p-2 border border-border bg-background font-semibold">Excused</td>
                    <td className="p-2 border border-border text-center">{data.attendance.excused}</td>
                    <td className="p-2 border border-border bg-background font-semibold">Total</td>
                    <td className="p-2 border border-border text-center">{data.attendance.total}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          <Button
            onClick={handleExport}
            loading={exporting}
          >
            {exporting ? 'Generating PDF...' : 'Download PDF'}
          </Button>
        </div>
      )}
    </div>
  );
}
