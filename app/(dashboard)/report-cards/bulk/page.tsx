'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

interface ClassOption {
  _id: string;
  name: string;
}

export default function BulkExportPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!isAdmin) {
      router.push('/report-cards');
      return;
    }

    async function loadClasses() {
      try {
        const res = await fetch('/api/classes?limit=100');
        const json = await res.json();
        if (json.success) setClasses(json.data.classes);
      } catch {
        setError('Failed to load classes');
      }
    }
    loadClasses();
  }, [isAdmin, router]);

  async function handleExport(e: FormEvent) {
    e.preventDefault();
    if (!selectedClass || !term || !academicYear) return;

    setError('');
    setSuccess('');
    setExporting(true);

    try {
      const res = await fetch('/api/report-cards/export/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId: selectedClass, term, academicYear }),
      });

      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(json?.error || 'Failed to export report cards');
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-cards-${selectedClass.slice(-6)}-${term.replace(/\s+/g, '-')}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setSuccess('Report cards downloaded successfully');
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Bulk Export Report Cards</h1>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}
      {success && (
        <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">{success}</div>
      )}

      <form onSubmit={handleExport} className="max-w-lg space-y-6">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Class</label>
          <select
            required
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="block w-full rounded-md border border-border px-3 py-2 text-sm"
          >
            <option value="">Select a class</option>
            {classes.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Term</label>
            <input
              type="text"
              required
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-text-secondary mb-1">Academic Year</label>
            <input
              type="text"
              required
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="block w-full rounded-md border border-border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            type="submit"
            disabled={!selectedClass || exporting}
            loading={exporting}
          >
            {exporting ? 'Generating PDFs...' : 'Download All as ZIP'}
          </Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => router.push('/report-cards')}
          >
            Back
          </Button>
        </div>

        {exporting && (
          <p className="text-sm text-text-muted">
            Generating PDFs for all active students in this class. This may take a moment...
          </p>
        )}
      </form>
    </div>
  );
}
