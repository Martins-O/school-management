'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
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

  function exportCSV() {
    const rows = [['Student', 'Present', 'Absent', 'Late', 'Excused', 'Total', 'Attendance %']];
    for (const r of report) {
      const student = students[r._id];
      const name = student ? `${student.firstName} ${student.lastName}` : r._id.slice(-6);
      const pct = r.total > 0 ? Math.round((r.present / r.total) * 100) : 0;
      rows.push([name, r.present.toString(), r.absent.toString(), r.late.toString(), r.excused.toString(), r.total.toString(), `${pct}%`]);
    }

    const csv = rows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${classId}-${dateFrom}-${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function getPctColor(pct: number): string {
    if (pct >= 90) return 'text-success';
    if (pct >= 75) return 'text-warning';
    return 'text-danger';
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
    {
      key: 'pct',
      header: '%',
      className: 'text-center',
      render: (row: StudentReport) => {
        const pct = row.total > 0 ? Math.round((row.present / row.total) * 100) : 0;
        return (
          <span className={`font-bold ${getPctColor(pct)}`}>
            {row.total > 0 ? `${pct}%` : '-'}
          </span>
        );
      },
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-bold text-text-primary">Attendance Report</h1>
        {report.length > 0 && (
          <Button variant="secondary" size="sm" onClick={exportCSV}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        )}
      </div>

      <Card className="mb-6">
        <div className="flex flex-wrap gap-4 items-end">
          <Select
            label="Class"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            options={[
              { value: '', label: 'Select a class' },
              ...classes.map((c) => ({
                value: c._id,
                label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})`,
              })),
            ]}
            className="w-64"
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
              style={{ height: '40px' }}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
              style={{ height: '40px' }}
            />
          </div>
          <Button onClick={loadReport} disabled={loading}>
            {loading ? 'Loading...' : 'Generate Report'}
          </Button>
        </div>
      </Card>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <Table
        columns={columns}
        data={report}
        loading={loading}
        emptyMessage="Select filters and generate a report."
      />
    </div>
  );
}
