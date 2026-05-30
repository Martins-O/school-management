'use client';

import { useState, useEffect } from 'react';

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

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Outstanding Balances</h1>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="mb-6 flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Term</label>
          <input type="text" value={term} onChange={(e) => { setTerm(e.target.value); setPage(1); }} className="rounded-md border border-gray-300 px-3 py-2 text-sm w-28" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
          <input type="text" value={academicYear} onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }} className="rounded-md border border-gray-300 px-3 py-2 text-sm w-28" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Class</label>
          <select value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); setPage(1); }} className="rounded-md border border-gray-300 px-3 py-2 text-sm">
            <option value="">All classes</option>
            {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </div>
        <button onClick={() => { setPage(1); fetchOutstanding(); }} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : summaries.length === 0 ? (
        <p className="text-gray-500">No outstanding balances.</p>
      ) : (
        <>
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Class</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <button onClick={() => toggleSort('amount')} className="hover:text-gray-700">
                      Total Owed {sortBy === 'amount' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                    </button>
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Unpaid Items</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {summaries.map((s) => (
                  <tr key={s.studentId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {s.firstName} {s.lastName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{s.className}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-red-700">
                      {s.totalOwed.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-500">{s.unpaidCount} of {s.feeCount}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <a href={`/dashboard/finance/students/${s.studentId}`} className="text-blue-600 hover:text-blue-900">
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
              <p className="text-sm text-gray-500">Page {pagination.page} of {pagination.totalPages}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-50">Previous</button>
                <button onClick={() => setPage((p) => p + 1)} disabled={page >= (pagination?.totalPages || 1)} className="rounded-md border border-gray-300 px-3 py-1 text-sm disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
