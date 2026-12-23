'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Download, FileText, Filter, AlertTriangle } from 'lucide-react';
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
  const { data: session, status } = useSession();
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
    if (status === 'loading') return;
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
  }, [isAdmin, router, status]);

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
    if (pct >= 90) return 'text-success bg-success/5 border-success/10';
    if (pct >= 75) return 'text-warning bg-warning/5 border-warning/10';
    return 'text-danger bg-danger/5 border-danger/10';
  }

  if (status === 'loading') {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm font-semibold text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex h-72 items-center justify-center">
        <p className="text-sm font-semibold text-text-secondary">Access denied.</p>
      </div>
    );
  }

  const columns = [
    {
      key: 'student',
      header: 'Student Name',
      render: (row: StudentReport) => {
        const student = students[row._id];
        return (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-xs font-black text-primary border border-primary/20">
              {student ? `${student.firstName.charAt(0)}${student.lastName.charAt(0)}` : 'ST'}
            </div>
            <span className="font-bold text-text-primary text-sm tracking-tight">
              {student ? `${student.firstName} ${student.lastName}` : row._id.slice(-6)}
            </span>
          </div>
        );
      },
    },
    {
      key: 'present',
      header: 'Present',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-success/10 text-success border border-success/20 font-mono">
          {row.present}
        </span>
      ),
    },
    {
      key: 'absent',
      header: 'Absent',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-danger/10 text-danger border border-danger/20 font-mono">
          {row.absent}
        </span>
      ),
    },
    {
      key: 'late',
      header: 'Late',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-warning/10 text-warning border border-warning/20 font-mono">
          {row.late}
        </span>
      ),
    },
    {
      key: 'excused',
      header: 'Excused',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-info/10 text-info border border-info/20 font-mono">
          {row.excused}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total Tracked',
      className: 'text-center',
      render: (row: StudentReport) => (
        <span className="font-bold text-text-secondary font-mono">{row.total}</span>
      ),
    },
    {
      key: 'pct',
      header: 'Ratio %',
      className: 'text-center',
      render: (row: StudentReport) => {
        const pct = row.total > 0 ? Math.round((row.present / row.total) * 100) : 0;
        return (
          <span className={`inline-flex items-center px-3 py-1 border rounded-full text-xs font-black font-mono ${getPctColor(pct)}`}>
            {row.total > 0 ? `${pct}%` : '-'}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Title */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-3xl font-black text-text-primary tracking-tight">Attendance Ledger Report</h1>
            <p className="text-xs text-text-secondary">Export structured present/absent data ratios for any student cohort.</p>
          </div>
        </div>
        {report.length > 0 && (
          <Button 
            variant="secondary" 
            size="sm" 
            onClick={exportCSV} 
            className="rounded-xl px-4 py-2 text-xs font-bold border-border/80 shadow-xs"
          >
            <Download className="mr-1.5 h-4 w-4" /> Export CSV Spreadsheet
          </Button>
        )}
      </div>

      {/* Filter Board */}
      <Card className="rounded-3xl p-6 hover:shadow-md transition-shadow duration-300">
        <div className="flex flex-col lg:flex-row gap-5 items-end">
          <div className="w-full lg:w-64">
            <Select
              label="Select Cohort Class"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              options={[
                { value: '', label: 'Select class...' },
                ...classes.map((c) => ({
                  value: c._id,
                  label: `${c.name} (${c.level === 'PRIMARY' ? 'Primary' : 'Secondary'})`,
                })),
              ]}
              className="font-medium"
            />
          </div>
          
          <div className="w-full lg:w-auto grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs uppercase font-extrabold tracking-wider text-text-secondary">From Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="block w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                  style={{ height: '40px' }}
                />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <label className="block text-xs uppercase font-extrabold tracking-wider text-text-secondary">To Date</label>
              <div className="relative">
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="block w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                  style={{ height: '40px' }}
                />
              </div>
            </div>
          </div>

          <Button 
            onClick={loadReport} 
            disabled={loading} 
            className="w-full lg:w-auto rounded-xl px-5 font-bold shadow-md shadow-primary/10 h-[40px] flex items-center justify-center"
          >
            <Filter className="mr-1.5 h-4 w-4" />
            {loading ? 'Compiling...' : 'Compile Ledger'}
          </Button>
        </div>
      </Card>

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-danger/10 bg-danger/5 px-4 py-3 text-sm font-medium text-danger animate-in fade-in duration-200">
          <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Report Table Wrap */}
      <div className="bg-surface border border-border/80 rounded-3xl overflow-hidden shadow-xs">
        <Table
          columns={columns}
          data={report}
          loading={loading}
          emptyMessage="Define cohort filters above and click Compile Ledger to generate report records."
        />
      </div>
    </div>
  );
}
