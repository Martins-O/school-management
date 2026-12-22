'use client';

import { useState, useEffect, useCallback } from 'react';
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
  const { data: session, status } = useSession();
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

  const fetchSubjects = useCallback(async () => {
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
  }, [levelFilter]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  if (status === 'loading') {
    return <LoadingSkeleton lines={6} />;
  }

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

  const totalCount = subjects.length;
  const primaryCount = subjects.filter(s => s.level === 'PRIMARY').length;
  const secondaryCount = subjects.filter(s => s.level === 'SECONDARY').length;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/80">
        <div>
          <h1
            className="text-3xl font-extrabold text-text-primary flex items-center gap-3 tracking-tight"
            style={{ fontFamily: 'var(--font-dm-serif-display)' }}
          >
            Subjects Directory
            <span className="text-sm font-semibold px-3 py-1 bg-primary/10 text-primary rounded-full border border-primary/20">
              {totalCount} Offered
            </span>
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Establish and manage course parameters, unique catalog codes, and active structures.
          </p>
        </div>
        {isAdmin && (
          <Button 
            onClick={() => setShowCreate(!showCreate)}
            className="shadow-md shadow-primary/10 hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 font-medium rounded-xl h-11 px-5 flex items-center gap-2 group shrink-0"
          >
            <Plus className={`h-4 w-4 transition-transform ${showCreate ? 'rotate-45' : ''}`} />
            <span>{showCreate ? 'Close Drawer' : 'Add Subject'}</span>
          </Button>
        )}
      </div>

      {/* Stats Counter */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-xs flex items-center justify-between group">
          <div>
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Catalog Size</span>
            <h3 className="text-3xl font-black text-text-primary mt-1.5 font-mono">{totalCount}</h3>
          </div>
          <div className="p-3 rounded-xl bg-primary/10 text-primary">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-xs flex items-center justify-between group">
          <div>
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Primary Subjects</span>
            <h3 className="text-3xl font-black text-text-primary mt-1.5 font-mono">{primaryCount}</h3>
          </div>
          <div className="p-3 rounded-xl bg-success/10 text-success">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-xs flex items-center justify-between group">
          <div>
            <span className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Secondary Subjects</span>
            <h3 className="text-3xl font-black text-text-primary mt-1.5 font-mono">{secondaryCount}</h3>
          </div>
          <div className="p-3 rounded-xl bg-info/10 text-info">
            <BookOpen className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Create Subject Drawer */}
      {showCreate && isAdmin && (
        <Card className="border border-border/80 shadow-md rounded-2xl p-6 bg-background/60">
          <div className="pb-3 border-b border-border/40 mb-4">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-text-primary">
              Register New Academic Subject
            </h3>
          </div>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
                Subject Name
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Mathematics"
                className="block w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                style={{ height: '42px' }}
              />
            </div>
            <div className="w-28">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
                Catalog Code
              </label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="MATH"
                className="block w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono text-center"
                style={{ height: '42px' }}
              />
            </div>
            <div className="w-40">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
                Target Stream
              </label>
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
                className="block w-full rounded-xl border border-border px-3.5 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-surface"
                style={{ height: '42px' }}
              >
                <option value="PRIMARY">Primary</option>
                <option value="SECONDARY">Secondary</option>
              </select>
            </div>
            <Button 
              onClick={handleCreate} 
              loading={creating} 
              className="h-[42px] px-6 rounded-xl font-bold text-xs shadow-sm shadow-primary/10"
            >
              {creating ? 'Registering...' : 'Register Subject'}
            </Button>
          </div>
        </Card>
      )}

      {/* Filters bar */}
      <div className="bg-surface border border-border/80 rounded-2xl p-5 shadow-xs flex justify-between items-center">
        <div className="w-48">
          <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-1.5 block">
            School level filter
          </label>
          <Select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            options={[
              { value: '', label: 'All Levels' },
              { value: 'PRIMARY', label: 'Primary' },
              { value: 'SECONDARY', label: 'Secondary' },
            ]}
            className="w-full"
          />
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {/* Table grid card */}
      <div className="bg-surface border border-border/80 rounded-2xl shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton lines={6} />
          </div>
        ) : filteredSubjects.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={BookOpen}
              title="No subjects registered"
              description={levelFilter ? 'Try changing the stream level filter.' : 'Add your first catalog subject to get started.'}
              action={isAdmin && !levelFilter ? { label: 'Register Subject', onClick: () => setShowCreate(true) } : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-background">
                <tr>
                  <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider">#</th>
                  <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider">Subject Name</th>
                  <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider">Code</th>
                  <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider">Target Stream</th>
                  <th className="px-6 py-3.5 text-left text-xs font-extrabold text-text-secondary uppercase tracking-wider">Status</th>
                  {isAdmin && <th className="px-6 py-3.5 text-right text-xs font-extrabold text-text-secondary uppercase tracking-wider">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredSubjects.map((subject, index) => (
                  <tr key={subject._id} className="hover:bg-background/40 transition-colors">
                    <td className="px-6 py-3.5 whitespace-nowrap text-sm font-bold text-text-muted font-mono">{index + 1}</td>
                    {editingId === subject._id ? (
                      <>
                        <td className="px-6 py-3.5">
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="rounded-xl border border-border px-3 py-1.5 text-sm text-text-primary w-48 focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                        </td>
                        <td className="px-6 py-3.5">
                          <input
                            type="text"
                            value={editCode}
                            onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                            className="rounded-xl border border-border px-3 py-1.5 text-sm text-text-primary font-mono w-24 text-center focus:outline-none focus:ring-2 focus:ring-primary/20"
                          />
                        </td>
                        <td className="px-6 py-3.5">
                          <select
                            value={editLevel}
                            onChange={(e) => setEditLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
                            className="rounded-xl border border-border px-3 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-surface"
                          >
                            <option value="PRIMARY">Primary</option>
                            <option value="SECONDARY">Secondary</option>
                          </select>
                        </td>
                        <td className="px-6 py-3.5" />
                        <td className="px-6 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button size="sm" onClick={() => handleSaveEdit(subject._id)} loading={saving} className="rounded-lg h-8 px-3 text-xs">
                              <Check className="h-3.5 w-3.5 mr-1" /> Save
                            </Button>
                            <Button variant="ghost" size="sm" onClick={cancelEdit} className="rounded-lg h-8 px-2">
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-6 py-3.5 whitespace-nowrap text-sm font-bold text-text-primary">
                          {subject.name}
                        </td>
                        <td className="px-6 py-3.5 whitespace-nowrap text-sm font-bold font-mono text-text-secondary">
                          {subject.code}
                        </td>
                        <td className="px-6 py-3.5 whitespace-nowrap">
                          <Badge variant={subject.level === 'PRIMARY' ? 'success' : 'info'}>
                            {subject.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                          </Badge>
                        </td>
                        <td className="px-6 py-3.5 whitespace-nowrap">
                          <Badge variant={subject.isActive ? 'success' : 'neutral'}>
                            {subject.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        {isAdmin && (
                          <td className="px-6 py-3.5 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button variant="ghost" size="sm" onClick={() => startEdit(subject)} className="rounded-lg h-8 w-8 p-0">
                                <Pencil className="h-3.5 w-3.5 text-text-secondary" />
                              </Button>
                              {confirmDeactivate === subject._id ? (
                                <div className="flex items-center gap-1.5 animate-in slide-in-from-right-2 duration-200">
                                  <Button size="sm" variant="danger" onClick={() => handleToggleActive(subject._id, subject.isActive)} loading={deactivating} className="rounded-lg h-8 px-3 text-xs">
                                    {subject.isActive ? 'Confirm Deactivate' : 'Reactivate'}
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => setConfirmDeactivate(null)} className="rounded-lg h-8 w-8 p-0">
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmDeactivate(subject._id)}
                                  className="rounded-lg h-8 w-8 p-0 hover:bg-danger-light"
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
        )}
      </div>
    </div>
  );
}
