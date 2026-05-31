'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Plus, Pencil, Trash2, X, Check, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { BookOpen } from 'lucide-react';

interface Subject {
  _id: string;
  name: string;
  code: string;
  level: 'PRIMARY' | 'SECONDARY';
  isActive: boolean;
}

export default function SubjectsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [levelFilter, setLevelFilter] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newLevel, setNewLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editLevel, setEditLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [saving, setSaving] = useState(false);

  const [confirmDeactivate, setConfirmDeactivate] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  async function fetchSubjects() {
    setLoading(true);
    setError('');
    try {
      const params = levelFilter ? `?level=${levelFilter}&limit=200` : '?limit=200';
      const res = await fetch(`/api/academic/subjects${params}`);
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
  }, [levelFilter]);

  function resetCreateForm() {
    setNewName('');
    setNewCode('');
    setNewLevel('PRIMARY');
    setShowCreate(false);
  }

  async function handleCreate() {
    if (!newName || !newCode) return;
    setError('');
    setCreating(true);
    try {
      const res = await fetch('/api/academic/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName, code: newCode.toUpperCase(), level: newLevel }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to create subject');
        return;
      }
      resetCreateForm();
      fetchSubjects();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setCreating(false);
    }
  }

  function startEdit(s: Subject) {
    setEditingId(s._id);
    setEditName(s.name);
    setEditCode(s.code);
    setEditLevel(s.level);
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit(id: string) {
    if (!editName || !editCode) return;
    setError('');
    setSaving(true);
    try {
      const res = await fetch(`/api/academic/subjects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, code: editCode.toUpperCase(), level: editLevel }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to update subject');
        return;
      }
      setEditingId(null);
      fetchSubjects();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(id: string, currentActive: boolean) {
    setError('');
    setDeactivating(true);
    try {
      const res = await fetch(`/api/academic/subjects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to update subject');
        return;
      }
      setConfirmDeactivate(null);
      fetchSubjects();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setDeactivating(false);
    }
  }

  const filteredSubjects = subjects;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-bold text-text-primary">Subjects</h1>
        {isAdmin && (
          <Button onClick={() => setShowCreate(!showCreate)}>
            <Plus className="h-4 w-4" /> {showCreate ? 'Cancel' : 'Add Subject'}
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <div className="mb-4">
        <Select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          options={[
            { value: '', label: 'All Levels' },
            { value: 'PRIMARY', label: 'Primary' },
            { value: 'SECONDARY', label: 'Secondary' },
          ]}
          className="w-48"
        />
      </div>

      {showCreate && isAdmin && (
        <Card className="mb-6">
          <h3 className="text-sm font-semibold text-text-primary mb-3">New Subject</h3>
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Name</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Mathematics"
                className="rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 w-48"
                style={{ height: '40px' }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Code</label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="MATH"
                className="rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 w-24 font-mono"
                style={{ height: '40px' }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Level</label>
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
                className="rounded-md border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                style={{ height: '40px' }}
              >
                <option value="PRIMARY">Primary</option>
                <option value="SECONDARY">Secondary</option>
              </select>
            </div>
            <Button onClick={handleCreate} loading={creating} className="h-10">
              {creating ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : filteredSubjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects found"
          description={levelFilter ? 'Try changing the level filter.' : 'Add your first subject to get started.'}
          action={isAdmin && !levelFilter ? { label: 'Add Subject', onClick: () => setShowCreate(true) } : undefined}
        />
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-background">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Code</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Level</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">Status</th>
                  {isAdmin && <th className="px-4 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSubjects.map((subject, index) => (
                  <tr key={subject._id} className="hover:bg-background">
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-text-muted">{index + 1}</td>
                    {editingId === subject._id ? (
                      <>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="rounded border border-border px-2 py-1 text-sm text-text-primary w-40"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={editCode}
                            onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                            className="rounded border border-border px-2 py-1 text-sm text-text-primary font-mono w-20"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={editLevel}
                            onChange={(e) => setEditLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
                            className="rounded border border-border px-2 py-1 text-sm text-text-primary"
                          >
                            <option value="PRIMARY">Primary</option>
                            <option value="SECONDARY">Secondary</option>
                          </select>
                        </td>
                        <td className="px-4 py-3" />
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button size="sm" onClick={() => handleSaveEdit(subject._id)} loading={saving}>
                              <Check className="h-3.5 w-3.5" /> Save
                            </Button>
                            <Button variant="ghost" size="sm" onClick={cancelEdit}>
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-text-primary">
                          {subject.name}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-mono text-text-secondary">
                          {subject.code}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant={subject.level === 'PRIMARY' ? 'success' : 'info'}>
                            {subject.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge variant={subject.isActive ? 'success' : 'neutral'}>
                            {subject.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        {isAdmin && (
                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="sm" onClick={() => startEdit(subject)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              {confirmDeactivate === subject._id ? (
                                <div className="flex items-center gap-1">
                                  <Button size="sm" variant="danger" onClick={() => handleToggleActive(subject._id, subject.isActive)} loading={deactivating}>
                                    {subject.isActive ? 'Deactivate' : 'Reactivate'}
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => setConfirmDeactivate(null)}>
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmDeactivate(subject._id)}
                                >
                                  {subject.isActive ? <Trash2 className="h-3.5 w-3.5 text-danger" /> : <RotateCcw className="h-3.5 w-3.5" />}
                                </Button>
                              )}
                            </div>
                          </td>
                        )}
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
