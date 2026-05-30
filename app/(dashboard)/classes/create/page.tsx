'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

export default function CreateClassPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [level, setLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [academicYear, setAcademicYear] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, level, academicYear }),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to create class');
        return;
      }

      setSuccess(true);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-6">Class Created</h1>
        <div className="rounded-lg border border-green-200 bg-success-light p-6">
          <p className="text-sm text-success mb-4">
            Class has been created successfully.
          </p>
          <Button onClick={() => router.push('/classes')}>
            Back to Classes
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Create Class</h1>

      <form onSubmit={handleSubmit} className="max-w-lg space-y-6">
        {error && (
          <div className="rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
        )}

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Class Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Year 7A, Primary 3"
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Level</label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
          >
            <option value="PRIMARY">Primary</option>
            <option value="SECONDARY">Secondary</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Academic Year</label>
          <input
            type="text"
            required
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="e.g. 2025/2026"
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
          />
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={loading} disabled={loading}>
            {loading ? 'Creating...' : 'Create Class'}
          </Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => router.push('/classes')}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
