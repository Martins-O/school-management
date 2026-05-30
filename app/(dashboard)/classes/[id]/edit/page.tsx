'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

export default function EditClassPage() {
  const router = useRouter();
  const params = useParams();

  const [name, setName] = useState('');
  const [level, setLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [academicYear, setAcademicYear] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/classes/${params.id}/students`);
        const json = await res.json();

        if (!json.success) {
          setError(json.error || 'Failed to load class');
          return;
        }

        const cls = json.data.class;
        setName(cls.name || '');
        setLevel(cls.level || 'PRIMARY');
        setAcademicYear(cls.academicYear || '');
      } catch {
        setError('Failed to load class');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const body: Record<string, unknown> = {};
      if (name) body.name = name;
      if (level) body.level = level;
      if (academicYear) body.academicYear = academicYear;

      const res = await fetch(`/api/classes/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to update class');
        return;
      }

      router.push(`/classes/${params.id}`);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingSkeleton lines={4} />;
  }

  if (error && !name) {
    return (
      <div className="rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-6">Edit Class</h1>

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
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            style={{ height: '40px' }}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Level</label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            style={{ height: '40px' }}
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
            className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
            style={{ height: '40px' }}
          />
        </div>

        <div className="flex gap-3">
          <Button type="submit" loading={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push(`/classes/${params.id}`)}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
