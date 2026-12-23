'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Table } from '@/components/ui/Table';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';

export interface OutstandingSummary {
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

interface OutstandingTableProps {
  onRecordPayment?: (item: OutstandingSummary) => void;
}

export function OutstandingTable({ onRecordPayment }: OutstandingTableProps) {
  const router = useRouter();
  const { academicYear: configYear, terms } = useSchoolConfig();

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [summaries, setSummaries] = useState<OutstandingSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [term, setTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [sortBy, setSortBy] = useState<'amount' | 'name'>('amount');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (configYear && !academicYear) {
      setAcademicYear(configYear);
      if (!term && terms.length > 0) setTerm(terms[0].name);
    }
  }, [configYear, terms, academicYear, term]);

  useEffect(() => {
    fetch('/api/classes?limit=100')
      .then((r) => r.json())
      .then((j) => { if (j.success) setClasses(j.data.classes); })
      .catch(() => {});
  }, []);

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
      params.set('limit', '10');
      if (selectedClass) params.set('classId', selectedClass);
      if (search) params.set('search', search);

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
  }, [term, academicYear, sortBy, sortDir, page, selectedClass, search]);

  useEffect(() => {
    fetchOutstanding();
  }, [fetchOutstanding]);

  function toggleSort(field: 'amount' | 'name') {
    if (sortBy === field) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(1);
  }

  function exportCSV() {
    const rows = [['Student', 'Class', 'Total Invoiced', 'Total Paid', 'Balance']];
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

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (item: OutstandingSummary) => (
        <span
          className="font-medium text-text-primary cursor-pointer select-none"
          onClick={() => toggleSort('name')}
        >
          {item.firstName} {item.lastName}
          {sortBy === 'name' ? (sortDir === 'desc' ? ' ↓' : ' ↑') : ''}
        </span>
      ),
    },
    {
      key: 'class',
      header: 'Class',
      render: (item: OutstandingSummary) => <span className="text-text-secondary">{item.className}</span>,
    },
    {
      key: 'totalInvoiced',
      header: 'Invoiced',
      className: 'text-right',
      render: (item: OutstandingSummary) => (
        <span className="text-text-secondary">{item.totalInvoiced.toFixed(2)}</span>
      ),
    },
    {
      key: 'totalPaid',
      header: 'Paid',
      className: 'text-right',
      render: (item: OutstandingSummary) => (
        <span className="text-success font-medium">{item.totalPaid.toFixed(2)}</span>
      ),
    },
    {
      key: 'balance',
      header: 'Balance',
      className: 'text-right',
      render: (item: OutstandingSummary) => (
        <span
          className={`font-bold ${item.balance / (item.totalInvoiced || 1) >= 0.7 ? 'text-danger' : item.balance > 0 ? 'text-warning' : 'text-success'}`}
        >
          {item.balance.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (item: OutstandingSummary) =>
        onRecordPayment ? (
          <Button
            variant="primary"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onRecordPayment(item);
            }}
          >
            Record Payment
          </Button>
        ) : (
          <a href={`/finance/students/${item.studentId}`} className="text-primary hover:text-primary text-sm font-medium">
            Ledger
          </a>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="relative flex-1 min-w-[240px]">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              Search students
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder="Search by name..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="block w-full rounded-xl border border-border pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                style={{ height: '42px' }}
              />
            </div>
          </div>

          <div className="w-full sm:w-48">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              Class group
            </label>
            <Select
              value={selectedClass}
              onChange={(e) => { setSelectedClass(e.target.value); setPage(1); }}
              options={[
                { value: '', label: 'All Classes' },
                ...classes.map((c) => ({ value: c._id, label: c.name })),
              ]}
              className="w-full"
            />
          </div>

          <div className="w-full sm:w-40">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              Term
            </label>
            <Input
              value={term}
              onChange={(e) => { setTerm(e.target.value); setPage(1); }}
              placeholder="Term 1"
            />
          </div>

          <div className="w-full sm:w-44">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
              Academic Year
            </label>
            <Input
              value={academicYear}
              onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }}
              placeholder="2025/2026"
            />
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => { setPage(1); fetchOutstanding(); }}>
              Refresh
            </Button>
            <Button variant="secondary" onClick={exportCSV} disabled={summaries.length === 0}>
              <Download className="h-4 w-4" /> Export
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-surface border border-border/80 rounded-2xl shadow-xs overflow-hidden">
        <Table
          columns={columns}
          data={summaries}
          loading={loading}
          emptyMessage="No outstanding student fees."
        />
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 pb-6 border-t border-border/60">
          <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            Showing {(pagination.page - 1) * pagination.limit + 1} -{' '}
            {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
            {pagination.total} students
          </p>
          <div className="flex gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="rounded-xl px-4 h-9 font-semibold transition-all hover:bg-border/60 disabled:opacity-40"
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= (pagination?.totalPages || 1)}
              className="rounded-xl px-4 h-9 font-semibold transition-all hover:bg-border/60 disabled:opacity-40"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
