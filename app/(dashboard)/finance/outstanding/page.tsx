'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { Download, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Table } from '@/components/ui/Table';
import { EmptyState } from '@/components/ui/EmptyState';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';

interface OutstandingSummary {
  studentId: string;
  feeId: string;
  firstName: string;
  lastName: string;
  level: string;
  className: string;
  totalInvoiced: number;
  totalPaid: number;
  totalOwed: number;
  balance: number;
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
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const { academicYear: configYear, terms } = useSchoolConfig();

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [summaries, setSummaries] = useState<OutstandingSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [selectedClass, setSelectedClass] = useState('');
  const [term, setTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [sortBy, setSortBy] = useState<'amount' | 'name'>('amount');

  useEffect(() => {
    if (configYear && !academicYear) {
      setAcademicYear(configYear);
      if (!term && terms.length > 0) setTerm(terms[0].name);
    }
  }, [configYear, terms, academicYear, term]);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!isAdmin) return;
    fetch('/api/classes?limit=100')
      .then((r) => r.json())
      .then((j) => { if (j.success) setClasses(j.data.classes); })
      .catch(() => {});
  }, [isAdmin]);

  const fetchOutstanding = useCallback(async () => {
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
  }, [term, academicYear, sortBy, sortDir, page, selectedClass]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchOutstanding();
  }, [fetchOutstanding, isAdmin]);

  function toggleSort(field: 'amount' | 'name') {
    if (sortBy === field) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(1);
  }

  function getBalanceColor(balance: number, totalInvoiced: number): string {
    if (totalInvoiced === 0) return 'text-text-secondary';
    const ratio = balance / totalInvoiced;
    if (ratio >= 0.7) return 'text-danger';
    if (ratio > 0) return 'text-warning';
    return 'text-success';
  }

  function exportCSV() {
    const rows = [['Student', 'Class', 'Total Owed', 'Total Paid', 'Balance']];
    for (const s of summaries) {
      rows.push([
        `${s.firstName} ${s.lastName}`,
        s.className,
        s.totalInvoiced.toFixed(2),
        s.totalPaid.toFixed(2),
        s.balance.toFixed(2),
      ]);
    }
    const csv = rows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `outstanding-report-${term}-${academicYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access Restricted"
        description="Finance management is available to administrators only."
      />
    );
  }

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (s: OutstandingSummary) => (
        <span
          className="font-medium text-text-primary cursor-pointer select-none"
          onClick={() => toggleSort('name')}
        >
          {s.firstName} {s.lastName}
          {sortBy === 'name' ? (sortDir === 'desc' ? ' ↓' : ' ↑') : ''}
        </span>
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
          {s.totalInvoiced.toFixed(2)}
          {sortBy === 'amount' ? (sortDir === 'desc' ? ' ↓' : ' ↑') : ''}
        </span>
      ),
    },
    {
      key: 'totalPaid',
      header: 'Total Paid',
      className: 'text-right',
      render: (s: OutstandingSummary) => (
        <span className="text-success font-medium">{s.totalPaid.toFixed(2)}</span>
      ),
    },
    {
      key: 'balance',
      header: 'Balance',
      className: 'text-right',
      render: (s: OutstandingSummary) => (
        <span className={`font-bold ${getBalanceColor(s.balance, s.totalInvoiced)}`}>
          {s.balance.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (s: OutstandingSummary) => (
        <a
          href={`/finance/students/${s.studentId}`}
          className="text-primary hover:text-primary text-sm font-medium"
        >
          Ledger
        </a>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-bold text-text-primary">Outstanding Balances</h1>
        {summaries.length > 0 && (
          <Button variant="secondary" size="sm" onClick={exportCSV}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <Select
          label="Class"
          value={selectedClass}
          onChange={(e) => { setSelectedClass(e.target.value); setPage(1); }}
          options={[
            { value: '', label: 'All classes' },
            ...classes.map((c) => ({ value: c._id, label: c.name })),
          ]}
          className="w-48"
        />
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text-primary">Term</label>
          <input
            type="text"
            value={term}
            onChange={(e) => { setTerm(e.target.value); setPage(1); }}
            className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
            style={{ height: '40px', width: '100px' }}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-text-primary">Academic Year</label>
          <input
            type="text"
            value={academicYear}
            onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }}
            className="rounded-md border border-border px-3 py-2 text-sm text-text-primary"
            style={{ height: '40px', width: '110px' }}
          />
        </div>
        <Button variant="secondary" onClick={() => { setPage(1); fetchOutstanding(); }}>
          Refresh
        </Button>
      </div>

      <Table
        columns={columns}
        data={summaries}
        loading={loading}
        emptyMessage="No outstanding balances found for the selected filters."
      />

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-text-secondary">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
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
