'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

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
      router.push('/dashboard/attendance');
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
    return <p className="text-gray-500">Redirecting...</p>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Attendance Report</h1>

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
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
          <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          onClick={loadReport}
          disabled={loading}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Generate Report'}
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <p className="text-gray-500">Generating report...</p>
      ) : report.length === 0 ? (
        <p className="text-gray-500">No data for the selected criteria.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-green-600 uppercase tracking-wider">Present</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-red-600 uppercase tracking-wider">Absent</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-yellow-600 uppercase tracking-wider">Late</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-blue-600 uppercase tracking-wider">Excused</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-600 uppercase tracking-wider">Total</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {report.map((row) => {
                const student = students[row._id];
                return (
                  <tr key={row._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {student ? `${student.firstName} ${student.lastName}` : row._id.slice(-6)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-green-700">{row.present}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-red-700">{row.absent}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-yellow-700">{row.late}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-blue-700">{row.excused}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-semibold text-gray-700">{row.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
