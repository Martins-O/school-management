'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';

interface AttendanceRecord {
  _id: string;
  studentId: string;
  classId: string;
  date: string;
  status: string;
  note?: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const statusVariant: Record<string, 'success' | 'danger' | 'warning' | 'info'> = {
  PRESENT: 'success',
  ABSENT: 'danger',
  LATE: 'warning',
  EXCUSED: 'info',
};

export default function StudentAttendancePage() {
  const params = useParams();

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams({ studentId: params.id as string, page: page.toString(), limit: '20' });
        if (dateFrom) query.set('dateFrom', dateFrom);
        if (dateTo) query.set('dateTo', dateTo);

        const res = await fetch(`/api/attendance?${query}`);
        const json = await res.json();

        if (!json.success) {
          setError(json.error || 'Failed to load attendance');
          return;
        }

        setRecords(json.data.attendance);
        setPagination(json.data.pagination);
      } catch {
        setError('Failed to load attendance');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id, page, dateFrom, dateTo]);

  const columns = [
    {
      key: 'date',
      header: 'Date',
      render: (r: AttendanceRecord) => (
        <span className="text-text-primary">{new Date(r.date).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r: AttendanceRecord) => (
        <Badge variant={statusVariant[r.status] || 'neutral'}>{r.status}</Badge>
      ),
    },
    {
      key: 'note',
      header: 'Note',
      render: (r: AttendanceRecord) => (
        <span className="text-text-muted">{r.note || '-'}</span>
      ),
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Attendance Records</h1>

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
          />
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <Table
        columns={columns}
        data={records}
        loading={loading}
        emptyMessage="No attendance records found."
      />

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-text-muted">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= (pagination?.totalPages || 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
