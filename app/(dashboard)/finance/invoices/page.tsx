'use client';

import { useState, useEffect } from 'react';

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
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [fees, setFees] = useState<Fee[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [term, setTerm] = useState('Term 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [selectedClass, setSelectedClass] = useState('');
  const [page, setPage] = useState(1);

  const [generating, setGenerating] = useState(false);
  const [generateResult, setGenerateResult] = useState<{
    created: number;
    skipped: number;
    totalStructures: number;
    totalStudents: number;
  } | null>(null);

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
    const colors: Record<string, string> = {
      UNPAID: 'bg-red-100 text-red-800',
      PARTIAL: 'bg-yellow-100 text-yellow-800',
      PAID: 'bg-green-100 text-green-800',
    };
    return (
      <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${colors[status] || ''}`}>
        {status}
      </span>
    );
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Invoices</h1>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">{success}</div>}

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Term</label>
          <input type="text" value={term} onChange={(e) => setTerm(e.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm w-28" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
          <input type="text" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm w-28" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Class (filter/generate)</label>
          <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} className="rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option value="">All classes</option>
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {generating ? 'Generating...' : 'Generate Invoices'}
          </button>
          <button
            onClick={() => { setPage(1); fetchFees(); }}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>
      </div>

      {generateResult && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          Created <strong>{generateResult.created}</strong> invoices,{' '}
          <strong>{generateResult.skipped}</strong> already existed, based on{' '}
          {generateResult.totalStructures} fee structures for {generateResult.totalStudents} students.
        </div>
      )}

      {loading ? (
        <p className="text-gray-500">Loading invoices...</p>
      ) : fees.length === 0 ? (
        <p className="text-gray-500">No invoices found. Generate invoices to get started.</p>
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Term</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fees.map((fee) => (
                  <tr key={fee._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {fee.studentId?.firstName} {fee.studentId?.lastName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{fee.description}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {fee.currency} {fee.amount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{statusBadge(fee.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{fee.term} {fee.academicYear}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <a
                        href={`/dashboard/finance/students/${fee.studentId?._id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Ledger
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= (pagination?.totalPages || 1)}
                  className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
