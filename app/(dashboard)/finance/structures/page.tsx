'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { Plus, X, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/Toast';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';

interface FeeStructure {
  _id: string;
  name: string;
  amount: number;
  currency: string;
  applicableTo: string;
  classId?: string;
  term: string;
  academicYear: string;
  isActive: boolean;
}

interface ClassOption {
  _id: string;
  name: string;
}

export default function FeeStructuresPage() {
  const toast = useToast();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const { academicYear: configYear, terms } = useSchoolConfig();

  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [deactivateId, setDeactivateId] = useState<string | null>(null);

  const [showSlideIn, setShowSlideIn] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [applicableTo, setApplicableTo] = useState<'ALL' | 'CLASS' | 'STUDENT'>('ALL');
  const [classId, setClassId] = useState('');
  const [term, setTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (configYear && !academicYear) {
      setAcademicYear(configYear);
      if (!term && terms.length > 0) setTerm(terms[0].name);
    }
  }, [configYear, terms, academicYear, term]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [saving, setSaving] = useState(false);

  async function fetchStructures() {
    setLoading(true);
    try {
      const res = await fetch('/api/finance/fee-structures');
      const json = await res.json();
      if (json.success) setStructures(json.data.structures);
      else setError(json.error || 'Failed to load');
    } catch {
      setError('Failed to load fee structures');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!isAdmin) { setLoading(false); return; }
    fetchStructures();
    fetch('/api/classes?limit=100')
      .then((r) => r.json())
      .then((j) => { if (j.success) setClasses(j.data.classes); })
      .catch(() => {});
  }, [isAdmin]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setCreating(true);
    try {
      const res = await fetch('/api/finance/fee-structures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          amount: parseFloat(amount),
          applicableTo,
          classId: applicableTo === 'CLASS' ? classId : null,
          term,
          academicYear,
        }),
      });
      const json = await res.json();
      if (!json.success) { toast.error(json.error || 'Failed to create'); return; }
      toast.success('Fee structure created');
      setName(''); setAmount(''); setApplicableTo('ALL'); setClassId('');
      setTerm(terms.length > 0 ? terms[0].name : ''); setAcademicYear(configYear || '');
      setShowSlideIn(false);
      fetchStructures();
    } catch { setError('An error occurred'); }
    finally { setCreating(false); }
  }

  async function handleDeactivate(id: string) {
    setDeactivateId(id);
  }

  async function confirmDeactivate() {
    if (!deactivateId) return;
    const id = deactivateId;
    setDeactivateId(null);
    try {
      const res = await fetch(`/api/finance/fee-structures/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        toast.success('Fee structure deactivated');
        fetchStructures();
      } else {
        toast.error(json.error || 'Failed to deactivate');
      }
    } catch { toast.error('An error occurred'); }
  }

  async function handleEdit(id: string) {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await fetch(`/api/finance/fee-structures/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, amount: parseFloat(editAmount) }),
      });
      const json = await res.json();
      if (!json.success) { setError(json.error || 'Failed to update'); return; }
      setSuccess('Fee structure updated');
      setEditingId(null);
      fetchStructures();
    } catch { setError('An error occurred'); }
    finally { setSaving(false); }
  }

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access Restricted"
        description="Finance management is available to administrators only."
      />
    );
  }

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (s: FeeStructure) => (
        <span className="font-medium text-text-primary">{s.name}</span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (s: FeeStructure) => (
        <span className="text-text-secondary">{s.currency} {s.amount.toFixed(2)}</span>
      ),
    },
    {
      key: 'appliesTo',
      header: 'Applies To',
      render: (s: FeeStructure) => (
        <span className="text-text-secondary">
          {s.applicableTo === 'ALL' ? 'All Students' : s.applicableTo === 'CLASS' ? 'By Class' : 'Specific Student'}
        </span>
      ),
    },
    {
      key: 'term',
      header: 'Term',
      render: (s: FeeStructure) => (
        <span className="text-text-secondary">{s.term} {s.academicYear}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (s: FeeStructure) => (
        <Badge variant={s.isActive ? 'success' : 'neutral'}>
          {s.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (s: FeeStructure) => (
        <>
          <button
            onClick={() => {
              setEditingId(s._id);
              setEditName(s.name);
              setEditAmount(s.amount.toString());
            }}
            className="text-primary hover:text-primary mr-3 text-sm font-medium"
          >
            Edit
          </button>
          {s.isActive && (
            <button
              onClick={() => handleDeactivate(s._id)}
              className="text-danger hover:text-danger text-sm font-medium"
            >
              Deactivate
            </button>
          )}
        </>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-2xl font-bold text-text-primary">Fee Structures</h1>
        <Button variant="primary" onClick={() => setShowSlideIn(true)}>
          <Plus className="h-4 w-4" /> Add Fee Structure
        </Button>
      </div>

      {error && <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>}
      {success && <div className="mb-4 rounded-md bg-success-light p-3 text-sm text-success">{success}</div>}

      <Table
        columns={columns}
        data={structures}
        loading={loading}
        emptyMessage="No fee structures defined."
      />

      {/* Slide-in create panel */}
      {showSlideIn && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setShowSlideIn(false)} />
          <div className="absolute right-0 top-0 h-full w-[480px] max-w-full bg-surface shadow-xl translate-x-0 transition-transform">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-text-primary">Create Fee Structure</h2>
              <button onClick={() => setShowSlideIn(false)} aria-label="Close" className="text-text-muted hover:text-text-primary">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-5 overflow-y-auto" style={{ height: 'calc(100% - 65px)' }}>
              <Input
                label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tuition Fee"
              />
              <Input
                label="Amount"
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
              />
              <Select
                label="Applicable To"
                value={applicableTo}
                onChange={(e) => setApplicableTo(e.target.value as 'ALL' | 'CLASS' | 'STUDENT')}
                options={[
                  { value: 'ALL', label: 'All Students' },
                  { value: 'CLASS', label: 'By Class' },
                  { value: 'STUDENT', label: 'Specific Student' },
                ]}
              />
              {applicableTo === 'CLASS' && (
                <Select
                  label="Class"
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  options={[
                    { value: '', label: 'Select class' },
                    ...classes.map((c) => ({ value: c._id, label: c.name })),
                  ]}
                />
              )}
              <Input
                label="Term"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                placeholder="Term 1"
              />
              <Input
                label="Academic Year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2025/2026"
              />
              <div className="pt-4">
                <Button type="submit" loading={creating} className="w-full">
                  {creating ? 'Creating...' : 'Create Fee Structure'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-surface rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Edit Fee Structure</h3>
            <div className="space-y-4">
              <Input
                label="Name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
              <Input
                label="Amount"
                type="number"
                step="0.01"
                min="0.01"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
              />
              <div className="flex gap-3 justify-end pt-2">
                <Button variant="secondary" onClick={() => setEditingId(null)}>Cancel</Button>
                <Button onClick={() => handleEdit(editingId)} loading={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deactivateId}
        onClose={() => setDeactivateId(null)}
        title="Deactivate Fee Structure"
        message="Are you sure you want to deactivate this fee structure? It will no longer be available for invoice generation."
        confirmLabel="Deactivate"
        variant="danger"
        onConfirm={confirmDeactivate}
      />
    </div>
  );
}
