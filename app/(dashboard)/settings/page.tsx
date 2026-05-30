'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useSession } from 'next-auth/react';

const CURRENCIES = [
  { code: 'NGN', name: 'Nigerian Naira' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'KES', name: 'Kenyan Shilling' },
  { code: 'GHS', name: 'Ghanaian Cedi' },
  { code: 'ZAR', name: 'South African Rand' },
  { code: 'UGX', name: 'Ugandan Shilling' },
  { code: 'TZS', name: 'Tanzanian Shilling' },
  { code: 'RWF', name: 'Rwandan Franc' },
  { code: 'XOF', name: 'West African CFA Franc' },
  { code: 'XAF', name: 'Central African CFA Franc' },
  { code: 'EGP', name: 'Egyptian Pound' },
  { code: 'MAD', name: 'Moroccan Dirham' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'CHF', name: 'Swiss Franc' },
];

interface SchoolData {
  name: string;
  type: string;
  address: string;
  contactEmail: string;
  slug: string;
  currency: string;
  academicYearConfig: {
    currentYear: string;
    terms: { name: string; startDate: string; endDate: string }[];
  };
  gradingConfig: {
    mode: 'PERCENTAGE' | 'LETTER';
    boundaries?: { label: string; min: number; max: number }[];
  };
  isActive: boolean;
}

type Tab = 'profile' | 'academic' | 'grading' | 'danger';

export default function SettingsPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [school, setSchool] = useState<SchoolData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [profileForm, setProfileForm] = useState({ name: '', address: '', contactEmail: '' });
  const [yearForm, setYearForm] = useState({ currentYear: '', terms: [] as { name: string; startDate: string; endDate: string }[] });
  const [gradingForm, setGradingForm] = useState<{ mode: 'PERCENTAGE' | 'LETTER'; boundaries: { label: string; min: string; max: string }[] }>({
    mode: 'PERCENTAGE',
    boundaries: [],
  });

  useEffect(() => {
    if (session?.user?.role !== 'ADMIN') return;
    async function load() {
      try {
        const res = await fetch('/api/school');
        const json = await res.json();
        if (json.success) {
          const s = json.data.school;
          setSchool(s);
          setProfileForm({ name: s.name, address: s.address, contactEmail: s.contactEmail });
          setYearForm({
            currentYear: s.academicYearConfig.currentYear,
            terms: s.academicYearConfig.terms.map((t: { name: string; startDate: string; endDate: string }) => ({
              ...t,
              startDate: t.startDate?.split('T')[0] || '',
              endDate: t.endDate?.split('T')[0] || '',
            })),
          });
          setGradingForm({
            mode: s.gradingConfig.mode,
            boundaries: (s.gradingConfig.boundaries || []).map((b: { label: string; min: number; max: number }) => ({
              label: b.label,
              min: String(b.min),
              max: String(b.max),
            })),
          });
        }
      } catch {
        setMessage({ type: 'error', text: 'Failed to load school settings' });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [session]);

  if (session?.user?.role !== 'ADMIN') {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-4 text-gray-500">Only administrators can access settings.</p>
      </div>
    );
  }

  if (loading) {
    return <p className="text-gray-500">Loading settings...</p>;
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'profile', label: 'School Profile' },
    { key: 'academic', label: 'Academic Year' },
    { key: 'grading', label: 'Grading' },
    { key: 'danger', label: 'Danger Zone' },
  ];

  async function patchSchool(body: Record<string, unknown>) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/school', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) {
        setMessage({ type: 'error', text: json.error || 'Update failed' });
        return;
      }
      setSchool(json.data.school);
      setMessage({ type: 'success', text: 'Settings updated successfully' });
    } catch {
      setMessage({ type: 'error', text: 'An unexpected error occurred' });
    } finally {
      setSaving(false);
    }
  }

  function handleProfileSubmit(e: FormEvent) {
    e.preventDefault();
    patchSchool(profileForm);
  }

  function handleAcademicSubmit(e: FormEvent) {
    e.preventDefault();
    patchSchool({
      academicYearConfig: {
        currentYear: yearForm.currentYear,
        terms: yearForm.terms.map((t) => ({
          name: t.name,
          startDate: t.startDate,
          endDate: t.endDate,
        })),
      },
    });
  }

  function handleGradingSubmit(e: FormEvent) {
    e.preventDefault();
    patchSchool({
      gradingConfig: {
        mode: gradingForm.mode,
        ...(gradingForm.mode === 'LETTER'
          ? { boundaries: gradingForm.boundaries.map((b) => ({ label: b.label, min: Number(b.min), max: Number(b.max) })) }
          : {}),
      },
    });
  }

  function handleDeactivate() {
    if (!window.confirm('Are you sure you want to deactivate this school? This will block all logins. This action can be reversed by contacting support.')) return;
    if (!window.confirm('This is irreversible without support intervention. Continue?')) return;
    patchSchool({ isActive: false });
  }

  function addTerm() {
    setYearForm((prev) => ({
      ...prev,
      terms: [...prev.terms, { name: '', startDate: '', endDate: '' }],
    }));
  }

  function updateTerm(index: number, field: string, value: string) {
    setYearForm((prev) => {
      const terms = [...prev.terms];
      terms[index] = { ...terms[index], [field]: value };
      return { ...prev, terms };
    });
  }

  function removeTerm(index: number) {
    setYearForm((prev) => ({
      ...prev,
      terms: prev.terms.filter((_, i) => i !== index),
    }));
  }

  function addBoundary() {
    setGradingForm((prev) => ({
      ...prev,
      boundaries: [...prev.boundaries, { label: '', min: '', max: '' }],
    }));
  }

  function updateBoundary(index: number, field: string, value: string) {
    setGradingForm((prev) => {
      const boundaries = [...prev.boundaries];
      boundaries[index] = { ...boundaries[index], [field]: value };
      return { ...prev, boundaries };
    });
  }

  function removeBoundary(index: number) {
    setGradingForm((prev) => ({
      ...prev,
      boundaries: prev.boundaries.filter((_, i) => i !== index),
    }));
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">School Settings</h1>

      <div className="border-b border-gray-200 mb-6">
        <nav className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setMessage(null); }}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {message && (
        <div
          className={`mb-4 rounded-md p-3 text-sm ${
            message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* School Profile Tab */}
      {activeTab === 'profile' && (
        <form onSubmit={handleProfileSubmit} className="max-w-lg space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">School Name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Address</label>
            <textarea
              value={profileForm.address}
              onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
              rows={2}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Contact Email</label>
            <input
              type="email"
              value={profileForm.contactEmail}
              onChange={(e) => setProfileForm((p) => ({ ...p, contactEmail: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Subdomain</label>
            <input
              type="text"
              value={school?.slug || ''}
              disabled
              className="mt-1 block w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500"
            />
            <p className="mt-1 text-xs text-gray-400">Subdomain cannot be changed after creation.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Currency</label>
            <select
              value={school?.currency || 'NGN'}
              disabled
              className="mt-1 block w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-400">Currency cannot be changed after onboarding.</p>
          </div>
          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* Academic Year Tab */}
      {activeTab === 'academic' && (
        <form onSubmit={handleAcademicSubmit} className="max-w-lg space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Current Academic Year</label>
            <input
              type="text"
              value={yearForm.currentYear}
              onChange={(e) => setYearForm((p) => ({ ...p, currentYear: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g. 2025/2026"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700">Terms</label>
              <button
                type="button"
                onClick={addTerm}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                + Add Term
              </button>
            </div>
            <div className="mt-2 space-y-3">
              {yearForm.terms.map((term, i) => (
                <div key={i} className="rounded-md border border-gray-200 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Term {i + 1}</span>
                    {yearForm.terms.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTerm(i)}
                        className="text-sm text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={term.name}
                      onChange={(e) => updateTerm(i, 'name', e.target.value)}
                      placeholder="e.g. Term 1"
                      className="rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <input
                      type="date"
                      value={term.startDate}
                      onChange={(e) => updateTerm(i, 'startDate', e.target.value)}
                      className="rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <input
                      type="date"
                      value={term.endDate}
                      onChange={(e) => updateTerm(i, 'endDate', e.target.value)}
                      className="rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* Grading Tab */}
      {activeTab === 'grading' && (
        <form onSubmit={handleGradingSubmit} className="max-w-lg space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Grading Mode</label>
            <div className="mt-2 flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="gradingMode"
                  value="PERCENTAGE"
                  checked={gradingForm.mode === 'PERCENTAGE'}
                  onChange={() => setGradingForm((p) => ({ ...p, mode: 'PERCENTAGE' }))}
                  className="text-blue-600"
                />
                <span className="text-sm text-gray-700">Percentage</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="gradingMode"
                  value="LETTER"
                  checked={gradingForm.mode === 'LETTER'}
                  onChange={() => setGradingForm((p) => ({ ...p, mode: 'LETTER' }))}
                  className="text-blue-600"
                />
                <span className="text-sm text-gray-700">Letter Grades</span>
              </label>
            </div>
          </div>

          {gradingForm.mode === 'LETTER' && (
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">Grade Boundaries</label>
                <button
                  type="button"
                  onClick={addBoundary}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  + Add Row
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {gradingForm.boundaries.map((b, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={b.label}
                      onChange={(e) => updateBoundary(i, 'label', e.target.value)}
                      placeholder="e.g. A"
                      className="w-20 rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <input
                      type="number"
                      value={b.min}
                      onChange={(e) => updateBoundary(i, 'min', e.target.value)}
                      placeholder="Min"
                      min={0}
                      max={100}
                      className="w-24 rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-500">to</span>
                    <input
                      type="number"
                      value={b.max}
                      onChange={(e) => updateBoundary(i, 'max', e.target.value)}
                      placeholder="Max"
                      min={0}
                      max={100}
                      className="w-24 rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => removeBoundary(i)}
                      className="text-sm text-red-600 hover:text-red-800"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* Danger Zone Tab */}
      {activeTab === 'danger' && (
        <div className="max-w-lg">
          <div className="rounded-md border border-red-200 bg-red-50 p-6">
            <h3 className="text-lg font-semibold text-red-800">Danger Zone</h3>
            <p className="mt-2 text-sm text-red-700">
              Deactivating your school will block all logins for this tenant. Teachers and
              administrators will not be able to access the system until the school is reactivated.
            </p>
            <button
              type="button"
              onClick={handleDeactivate}
              disabled={saving || !school?.isActive}
              className="mt-4 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {saving ? 'Processing...' : 'Deactivate School'}
            </button>
            {!school?.isActive && (
              <p className="mt-2 text-sm text-red-600 font-medium">
                This school is currently deactivated.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
