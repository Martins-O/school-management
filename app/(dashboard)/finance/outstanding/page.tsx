'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';

interface OutstandingSummary {
  studentId: string;
  firstName: string;
  lastName: string;
  level: string;
  className: string;
  totalOwed: number;
  feeCount: number;
  unpaidCount: number;
}

interface ClassOption {
  _id: string;
  name: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function OutstandingPage() {
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [summaries, setSummaries] = useState<OutstandingSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [selectedClass, setSelectedClass] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [sortBy, setSortBy] = useState<'amount' | 'name'>('amount');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetch('/api/classes?limit=100')
      .then((r) => r.json())
      .then((j) => { if (j.success) setClasses(j.data.classes); })
      .catch(() => {});
  }, []);

  async function fetchOutstanding() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('term', term);
      params.set('academicYear', academicYear);
      params.set('sortBy', sortBy);
      params.set('sortDir', sortDir);
      params.set('page', page.toString());
      if (selectedClass) params.set('classId', selectedClass);

      const res = await fetch(`/api/finance/fees/outstanding?${params}`);
      const json = await res.json();
      if (json.success) {
        setSummaries(json.data.summaries);
        setPagination(json.data.pagination);
      } else {
        setError(json.error || 'Failed to load');
      }
    } catch {
      setError('Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOutstanding();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, sortBy, sortDir]);

  function toggleSort(field: 'amount' | 'name') {
    if (sortBy === field) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(1);
  }

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (s: OutstandingSummary) => (
        <span className="font-medium text-text-primary">{s.firstName} {s.lastName}</span>
      ),
    },
    {
      key: 'class',
      header: 'Class',
      render: (s: OutstandingSummary) => <span className="text-text-secondary">{s.className}</span>,
    },
    {
      key: 'totalOwed',
      header: 'Total Owed',
      className: 'text-right',
      render: (s: OutstandingSummary) => (
        <span
          className={`font-semibold cursor-pointer select-none ${sortBy === 'amount' ? 'text-text-primary' : 'text-text-secondary'}`}
          onClick={() => toggleSort('amount')}
        >
          {s.totalOwed.toFixed(2)} {sortBy === 'amount' ? (sortDir === 'desc' ? ' ↓' : ' ↑') : ''}
        </span>
      ),
    },
    {
      key: 'unpaidItems',
      header: 'Unpaid Items',
      className: 'text-center',
      render: (s: OutstandingSummary) => (
        <span className="text-text-secondary">{s.unpaidCount} of {s.feeCount}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (s: OutstandingSummary) => (
        <a
          href={`/finance/students/${s.studentId}`}
          className="text-primary hover:text-primary"
        >
          Ledger
        </a>
      ),
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Outstanding Balances</h1>

      {error && <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>}

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Term</label>
          <input type="text" value={term} onChange={(e) => { setTerm(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm w-28" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Academic Year</label>
          <input type="text" value={academicYear} onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm w-28" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
          <select value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); setPage(1); }} className="rounded-md border border-border px-3 py-2 text-sm">
            <option value="">All classes</option>
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
        <Button variant="secondary" onClick={() => { setPage(1); fetchOutstanding(); }}>
          Refresh
        </Button>
      </div>

      <Table
        columns={columns}
        data={summaries}
        loading={loading}
        emptyMessage="No outstanding balances."
      />

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-text-secondary">Page {pagination.page} of {pagination.totalPages}</p>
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
