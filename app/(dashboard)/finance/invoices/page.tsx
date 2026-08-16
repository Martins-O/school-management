'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Table } from '@/components/ui/Table';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';

interface Fee {
  _id: string;
  studentId: { _id: string; firstName: string; lastName: string; level: string };
  feeStructureId: { _id: string; name: string };
  description: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: string;
  term: string;
  academicYear: string;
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

export default function InvoicesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.role === 'ADMIN';
  const isLoadingSession = status === 'loading';
  const { academicYear: configYear, terms } = useSchoolConfig();

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [term, setTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (configYear && !academicYear) {
      setAcademicYear(configYear);
      if (!term && terms.length > 0) setTerm(terms[0].name);
    }
  }, [configYear, terms, academicYear, term]);

  const [generating, setGenerating] = useState(false);
  const [generateResult, setGenerateResult] = useState<{
    created: number;
    skipped: number;
    totalStructures: number;
    totalStudents: number;
  } | null>(null);

  useEffect(() => {
    if (!isLoadingSession && !isAdmin) {
      router.replace('/dashboard');
    }
  }, [isLoadingSession, isAdmin, router]);

  useEffect(() => {
    fetch('/api/classes?limit=100')
      .then((r) => r.json())
      .then((j) => { if (j.success) setClasses(j.data.classes); })
      .catch(() => {});
  }, []);

  async function fetchFees() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('page', page.toString());
      params.set('term', term);
      params.set('academicYear', academicYear);
      if (selectedClass) params.set('classId', selectedClass);

      const res = await fetch(`/api/finance/fees?${params}`);
      const json = await res.json();
      if (json.success) {
        setFees(json.data.fees);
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
    fetchFees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  if (isLoadingSession) return null;
  if (!isAdmin) return null;

  async function handleGenerate() {
    setError('');
    setSuccess('');
    setGenerateResult(null);
    setGenerating(true);
    try {
      const res = await fetch('/api/finance/fees/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: selectedClass || undefined,
          all: !selectedClass,
          term,
          academicYear,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to generate');
        return;
      }
      setGenerateResult(json.data);
      setSuccess(`Generated ${json.data.created} new invoices (${json.data.skipped} skipped)`);
      fetchFees();
    } catch {
      setError('An error occurred');
    } finally {
      setGenerating(false);
    }
  }

  const statusBadge = (status: string) => {
    const variantMap: Record<string, 'success' | 'warning' | 'danger'> = {
      UNPAID: 'danger',
      PARTIAL: 'warning',
      PAID: 'success',
    };
    return <Badge variant={variantMap[status] || 'neutral'}>{status}</Badge>;
  };

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (fee: Fee) => (
        <span className="font-medium text-text-primary">
          {fee.studentId?.firstName} {fee.studentId?.lastName}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (fee: Fee) => <span className="text-text-secondary">{fee.description}</span>,
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (fee: Fee) => (
        <span className="text-text-secondary">
          {fee.currency} {fee.amount.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (fee: Fee) => statusBadge(fee.status),
    },
    {
      key: 'term',
      header: 'Term',
      render: (fee: Fee) => (
        <span className="text-text-secondary">{fee.term} {fee.academicYear}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (fee: Fee) => (
        <a
          href={`/finance/students/${fee.studentId?._id}`}
          className="text-primary hover:text-primary"
        >
          Ledger
        </a>
      ),
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Invoices</h1>

      {error && <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>}
      {success && <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">{success}</div>}

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Term</label>
          <input type="text" value={term} onChange={(e) => setTerm(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm w-28" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Academic Year</label>
          <input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm w-28" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Class (filter/generate)</label>
          <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} className="rounded-md border border-border px-3 py-2 text-sm">
            <option value="">All classes</option>
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleGenerate}
            loading={generating}
          >
            {generating ? 'Generating...' : 'Generate Invoices'}
          </Button>
          <Button
            variant="secondary"
            onClick={() => { setPage(1); fetchFees(); }}
          >
            Refresh
          </Button>
        </div>
      </div>

      {generateResult && (
        <div className="mb-4 rounded-lg border border-border bg-success-light p-4 text-sm text-success">
          Created <strong>{generateResult.created}</strong> invoices,{' '}
          <strong>{generateResult.skipped}</strong> already existed, based on{' '}
          {generateResult.totalStructures} fee structures for {generateResult.totalStudents} students.
        </div>
      )}

      <Table
        columns={columns}
        data={fees}
        loading={loading}
        emptyMessage="No invoices found. Generate invoices to get started."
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
