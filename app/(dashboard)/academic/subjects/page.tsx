'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';

interface Subject {
  _id: string;
  name: string;
  code: string;
  level: string;
}

export default function SubjectsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [level, setLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [creating, setCreating] = useState(false);

  async function fetchSubjects() {
    setLoading(true);
    try {
      const res = await fetch('/api/academic/subjects');
      const json = await res.json();
      if (json.success) {
        setSubjects(json.data.subjects);
      } else {
        setError(json.error || 'Failed to load subjects');
      }
    } catch {
      setError('Failed to load subjects');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSubjects();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const res = await fetch('/api/academic/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, code, level }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to create subject');
        return;
      }
      setName('');
      setCode('');
      setLevel('PRIMARY');
      setShowCreate(false);
      fetchSubjects();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Deactivate this subject?')) return;
    try {
      const res = await fetch(`/api/academic/subjects/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        fetchSubjects();
      } else {
        setError(json.error || 'Failed to deactivate subject');
      }
    } catch {
      setError('An unexpected error occurred');
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (s: Subject) => <span className="font-medium text-text-primary">{s.name}</span>,
    },
    {
      key: 'code',
      header: 'Code',
      render: (s: Subject) => <span className="text-text-muted">{s.code}</span>,
    },
    {
      key: 'level',
      header: 'Level',
      render: (s: Subject) => <span className="text-text-muted">{s.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</span>,
    },
    ...(isAdmin ? [{
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (s: Subject) => (
        <button onClick={() => handleDelete(s._id)} className="text-danger hover:text-danger">
          Deactivate
        </button>
      ),
    }] : []),
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Subjects</h1>
        {isAdmin && (
          <Button onClick={() => setShowCreate(!showCreate)}>
            {showCreate ? 'Cancel' : 'Add Subject'}
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {showCreate && isAdmin && (
        <form onSubmit={handleCreate} className="mb-6 rounded-lg border border-border bg-background p-4 max-w-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Code</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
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
            <div className="flex items-end">
              <Button type="submit" disabled={creating}>
                {creating ? 'Creating...' : 'Create'}
              </Button>
            </div>
          </div>
        </form>
      )}

      <Table
        columns={columns}
        data={subjects}
        loading={loading}
        emptyMessage="No subjects found."
      />
    </div>
  );
}
