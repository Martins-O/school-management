'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';

interface ClassOption {
  _id: string;
  name: string;
  level: string;
}

interface StudentReport {
  _id: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

interface StudentInfo {
  _id: string;
  firstName: string;
  lastName: string;
}

export default function AttendanceReportPage() {
  const { data: session } = useSession();
  const router = useRouter();

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [classId, setClassId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [report, setReport] = useState<StudentReport[]>([]);
  const [students, setStudents] = useState<Record<string, StudentInfo>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    if (!isAdmin) {
      router.push('/attendance');
      return;
    }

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
  }, [isAdmin, router]);

  async function loadReport() {
    if (!classId || !dateFrom || !dateTo) {
      setError('Please select a class and date range');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const query = new URLSearchParams({
        classId,
        dateFrom,
        dateTo,
        report: 'true',
        limit: '100',
      });

      const [reportRes, studentsRes] = await Promise.all([
        fetch(`/api/attendance?${query}`),
        fetch(`/api/classes/${classId}/students`),
      ]);

      const reportJson = await reportRes.json();
      const studentsJson = await studentsRes.json();

      if (!reportJson.success) {
        setError(reportJson.error || 'Failed to load report');
        return;
      }

      setReport(reportJson.data.report || []);

      const studentMap: Record<string, StudentInfo> = {};
      if (studentsJson.success && studentsJson.data.students) {
        (studentsJson.data.students as StudentInfo[]).forEach((s) => {
          studentMap[s._id] = s;
        });
      }
      setStudents(studentMap);
    } catch {
      setError('Failed to load report');
    } finally {
      setLoading(false);
    }
  }

  if (!isAdmin) {
    return <p className="text-text-muted">Redirecting...</p>;
  }

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (row: StudentReport) => {
        const student = students[row._id];
        return (
          <span className="font-medium text-text-primary">
            {student ? `${student.firstName} ${student.lastName}` : row._id.slice(-6)}
          </span>
        );
      },
    },
    {
      key: 'present',
      header: 'Present',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="font-semibold text-success">{row.present}</span>
      ),
    },
    {
      key: 'absent',
      header: 'Absent',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="font-semibold text-danger">{row.absent}</span>
      ),
    },
    {
      key: 'late',
      header: 'Late',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="font-semibold text-warning">{row.late}</span>
      ),
    },
    {
      key: 'excused',
      header: 'Excused',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="font-semibold text-info">{row.excused}</span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="font-semibold text-text-secondary">{row.total}</span>
      ),
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Attendance Report</h1>

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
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
          <label className="block text-sm font-medium text-text-secondary mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
          />
        </div>
        <Button onClick={loadReport} disabled={loading}>
          {loading ? 'Loading...' : 'Generate Report'}
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <Table
        columns={columns}
        data={report}
        loading={loading}
        emptyMessage="No data for the selected criteria."
      />
    </div>
  );
}
