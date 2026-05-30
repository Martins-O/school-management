'use client';

import { useState, useEffect, FormEvent } from 'react';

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
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [applicableTo, setApplicableTo] = useState<'ALL' | 'CLASS' | 'STUDENT'>('ALL');
  const [classId, setClassId] = useState('');
  const [term, setTerm] = useState('Term 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [creating, setCreating] = useState(false);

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
    fetchStructures();
    fetch('/api/classes?limit=100')
      .then((r) => r.json())
      .then((j) => { if (j.success) setClasses(j.data.classes); })
      .catch(() => {});
  }, []);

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
      if (!json.success) { setError(json.error || 'Failed to create'); return; }
      setSuccess('Fee structure created');
      setName(''); setAmount(''); setApplicableTo('ALL'); setClassId(''); setShowCreate(false);
      fetchStructures();
    } catch { setError('An error occurred'); }
    finally { setCreating(false); }
  }

  async function handleDeactivate(id: string) {
    if (!confirm('Deactivate this fee structure?')) return;
    try {
      const res = await fetch(`/api/finance/fee-structures/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) fetchStructures();
      else setError(json.error || 'Failed to deactivate');
    } catch { setError('An error occurred'); }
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

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Fee Structures</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          {showCreate ? 'Cancel' : 'Add Fee Structure'}
        </button>
      </div>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">{success}</div>}

      {showCreate && (
        <form onSubmit={handleCreate} className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4 max-w-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
              <input type="number" step="0.01" min="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Applies To</label>
              <select value={applicableTo} onChange={(e) => setApplicableTo(e.target.value as 'ALL' | 'CLASS' | 'STUDENT')} className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="ALL">All Students</option>
                <option value="CLASS">Specific Class</option>
                <option value="STUDENT">Specific Student</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Class (if applicable)</label>
              <select value={classId} onChange={(e) => setClassId(e.target.value)} disabled={applicableTo !== 'CLASS'} className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm">
                <option value="">Select class</option>
                {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Term</label>
              <input type="text" required value={term} onChange={(e) => setTerm(e.target.value)} className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
              <input type="text" required value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
            </div>
            <div className="col-span-2 flex justify-end">
              <button type="submit" disabled={creating} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
                {creating ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : structures.length === 0 ? (
        <p className="text-gray-500">No fee structures defined.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Applies To</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Term</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {structures.map((s) => (
                <tr key={s._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{s.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{s.currency} {s.amount.toFixed(2)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{s.applicableTo}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{s.term} {s.academicYear}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => {
                        setEditingId(s._id);
                        setEditName(s.name);
                        setEditAmount(s.amount.toString());
                      }}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      Edit
                    </button>
                    <button onClick={() => handleDeactivate(s._id)} className="text-red-600 hover:text-red-900">
                      Deactivate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingId && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Edit Fee Structure</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                <input type="number" step="0.01" min="0.01" value={editAmount} onChange={(e) => setEditAmount(e.target.value)} className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm" />
              </div>
              <div className="flex gap-3 justify-end">
                <button onClick={() => setEditingId(null)} className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
                <button onClick={() => handleEdit(editingId)} disabled={saving} className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50">{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
