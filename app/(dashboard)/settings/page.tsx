'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { ShieldAlert, AlertTriangle, Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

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

interface TermForm {
  name: string;
  startDate: string;
  endDate: string;
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [school, setSchool] = useState<SchoolData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Profile form
  const [profileForm, setProfileForm] = useState({ name: '', address: '', contactEmail: '' });

  // Academic year form
  const [yearForm, setYearForm] = useState({ currentYear: '', terms: [] as TermForm[] });

  // Grading form
  const [gradingForm, setGradingForm] = useState<{
    mode: 'PERCENTAGE' | 'LETTER';
    boundaries: { label: string; min: string; max: string }[];
  }>({ mode: 'PERCENTAGE', boundaries: [] });

  // Modals
  const [switchModeModal, setSwitchModeModal] = useState(false);
  const [deleteTermModal, setDeleteTermModal] = useState<number | null>(null);
  const [confirmName, setConfirmName] = useState('');

  const TABS: { key: Tab; label: string }[] = [
    { key: 'profile', label: 'School Profile' },
    { key: 'academic', label: 'Academic Year' },
    { key: 'grading', label: 'Grading' },
    { key: 'danger', label: 'Danger Zone' },
  ];

  useEffect(() => {
    if (!isAdmin) { setLoading(false); return; }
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
            terms: (s.academicYearConfig.terms || []).map((t: { name: string; startDate: string; endDate: string }) => ({
              name: t.name,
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
  }, [isAdmin]);

  function showSuccess(text: string) {
    setMessage({ type: 'success', text });
  }

  function showError(text: string) {
    setMessage({ type: 'error', text });
  }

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
        showError(json.error || 'Update failed');
        return;
      }
      setSchool(json.data.school);
      showSuccess('Settings updated successfully');
    } catch {
      showError('An unexpected error occurred');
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
        terms: yearForm.terms.map((t) => ({ name: t.name, startDate: t.startDate, endDate: t.endDate })),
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

  function handleModeSwitch() {
    const newMode = gradingForm.mode === 'PERCENTAGE' ? 'LETTER' : 'PERCENTAGE';
    setGradingForm((prev) => ({
      mode: newMode,
      boundaries: newMode === 'LETTER'
        ? (school?.gradingConfig.boundaries || []).map((b) => ({ label: b.label, min: String(b.min), max: String(b.max) }))
        : [],
    }));
    setSwitchModeModal(false);
  }

  function handleDeactivate() {
    if (confirmName !== school?.name) return;
    patchSchool({ isActive: false });
    setConfirmName('');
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

  function confirmDeleteTerm(index: number) {
    setDeleteTermModal(index);
  }

  function executeDeleteTerm() {
    if (deleteTermModal === null) return;
    setYearForm((prev) => ({
      ...prev,
      terms: prev.terms.filter((_, i) => i !== deleteTermModal),
    }));
    setDeleteTermModal(null);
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

  function getTypeBadgeVariant(type: string): 'primary' | 'info' | 'success' {
    switch (type) {
      case 'PRIMARY': return 'success';
      case 'SECONDARY': return 'info';
      default: return 'primary';
    }
  }

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access Restricted"
        description="Only administrators can access school settings."
      />
    );
  }

  if (loading) {
    return <p className="text-text-muted">Loading settings...</p>;
  }

  if (!school) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="No Data"
        description="Could not load school settings."
      />
    );
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-text-primary mb-6">School Settings</h1>

      <div className="flex gap-8">
        {/* Vertical tab nav */}
        <nav className="w-48 shrink-0 space-y-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setMessage(null); }}
              className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-primary-light text-primary border-l-[3px] border-primary'
                  : 'text-text-secondary hover:bg-background hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Content area */}
        <div className="flex-1 min-w-0 max-w-2xl">
          {message && (
            <div
              className={`mb-4 rounded-md p-3 text-sm ${
                message.type === 'success' ? 'bg-success-light text-success' : 'bg-danger-light text-danger'
              }`}
            >
              {message.text}
            </div>
          )}

          {/* School Profile */}
          {activeTab === 'profile' && (
            <form onSubmit={handleProfileSubmit} className="space-y-5">
              <Input
                label="School Name"
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-primary">School Type</label>
                <div className="flex items-center gap-3">
                  <Badge variant={getTypeBadgeVariant(school.type)}>
                    {school.type === 'BOTH' ? 'Primary & Secondary' : school.type.charAt(0) + school.type.slice(1).toLowerCase()}
                  </Badge>
                  <span className="text-xs text-text-muted">Set during onboarding and cannot be changed.</span>
                </div>
              </div>
              <Textarea
                label="Address"
                value={profileForm.address}
                onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                rows={2}
              />
              <Input
                label="Contact Email"
                type="email"
                value={profileForm.contactEmail}
                onChange={(e) => setProfileForm((p) => ({ ...p, contactEmail: e.target.value }))}
              />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-primary">Subdomain</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={school.slug}
                    disabled
                    className="block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-text-muted cursor-not-allowed"
                    style={{ height: '40px' }}
                  />
                  <div className="relative group">
                    <Info className="h-4 w-4 text-text-muted cursor-help shrink-0" />
                    <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block bg-surface border border-border text-text-secondary text-xs rounded-md px-3 py-2 whitespace-nowrap shadow-lg z-10">
                      The subdomain is set during onboarding and cannot be modified.
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-primary">Currency</label>
                <input
                  type="text"
                  value={`${school.currency}`}
                  disabled
                  className="block w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-text-muted cursor-not-allowed"
                  style={{ height: '40px' }}
                />
                <p className="mt-1 text-xs text-text-muted">Currency is set during onboarding and cannot be changed.</p>
              </div>
              <Button type="submit" loading={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          )}

          {/* Academic Year */}
          {activeTab === 'academic' && (
            <form onSubmit={handleAcademicSubmit} className="space-y-5">
              <Input
                label="Current Academic Year"
                value={yearForm.currentYear}
                onChange={(e) => setYearForm((p) => ({ ...p, currentYear: e.target.value }))}
                placeholder="e.g. 2025/2026"
              />
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-text-primary">Terms</label>
                  <Button type="button" variant="ghost" size="sm" onClick={addTerm}>
                    + Add Term
                  </Button>
                </div>
                <div className="space-y-3">
                  {yearForm.terms.map((term, i) => (
                    <div key={i} className="rounded-md border border-border p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-text-primary">Term {i + 1}</span>
                        {yearForm.terms.length > 1 && (
                          <button
                            type="button"
                            onClick={() => confirmDeleteTerm(i)}
                            className="text-xs text-text-muted hover:text-danger"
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
                          className="rounded-md border border-border px-2 py-1.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <input
                          type="date"
                          value={term.startDate}
                          onChange={(e) => updateTerm(i, 'startDate', e.target.value)}
                          className="rounded-md border border-border px-2 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <input
                          type="date"
                          value={term.endDate}
                          onChange={(e) => updateTerm(i, 'endDate', e.target.value)}
                          className="rounded-md border border-border px-2 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <Button type="submit" loading={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          )}

          {/* Grading */}
          {activeTab === 'grading' && (
            <form onSubmit={handleGradingSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">Current Mode</label>
                <div className="flex items-center gap-3">
                  <Badge variant="primary">
                    {gradingForm.mode === 'PERCENTAGE' ? 'Percentage' : 'Letter Grades'}
                  </Badge>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setSwitchModeModal(true)}
                  >
                    Switch Mode
                  </Button>
                </div>
              </div>

              {gradingForm.mode === 'LETTER' && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-text-primary">Grade Boundaries</label>
                    <Button type="button" variant="ghost" size="sm" onClick={addBoundary}>
                      + Add Row
                    </Button>
                  </div>
                  <p className="text-xs text-text-muted mb-3">
                    Define the score ranges for each letter grade (out of 100).
                  </p>
                  <div className="space-y-2">
                    {gradingForm.boundaries.map((b, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={b.label}
                          onChange={(e) => updateBoundary(i, 'label', e.target.value)}
                          placeholder="e.g. A"
                          className="w-20 rounded-md border border-border px-2 py-1.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <input
                          type="number"
                          value={b.min}
                          onChange={(e) => updateBoundary(i, 'min', e.target.value)}
                          placeholder="Min"
                          className="w-24 rounded-md border border-border px-2 py-1.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <span className="text-sm text-text-muted">to</span>
                        <input
                          type="number"
                          value={b.max}
                          onChange={(e) => updateBoundary(i, 'max', e.target.value)}
                          placeholder="Max"
                          className="w-24 rounded-md border border-border px-2 py-1.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <button
                          type="button"
                          onClick={() => removeBoundary(i)}
                          className="text-text-muted hover:text-danger shrink-0 text-sm"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Button type="submit" loading={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          )}

          {/* Danger Zone */}
          {activeTab === 'danger' && (
            <div>
              <Card className="border-danger/30">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-light">
                    <AlertTriangle className="h-5 w-5 text-danger" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-danger">Deactivate School Account</h3>
                    <div className="mt-2 space-y-2 text-sm text-text-secondary">
                      <p>
                        This will immediately <strong>block all logins</strong> for{' '}
                        <strong>{school.name}</strong>. Teachers and administrators will not be able
                        to access the system.
                      </p>
                      <p>
                        All student, staff, academic, and financial data will be preserved and can
                        be restored by contacting support.
                      </p>
                    </div>

                    {school.isActive ? (
                      <div className="mt-4 space-y-3">
                        <label className="block text-sm font-medium text-text-primary">
                          Type <strong className="font-mono">{school.name}</strong> to confirm:
                        </label>
                        <input
                          type="text"
                          value={confirmName}
                          onChange={(e) => setConfirmName(e.target.value)}
                          placeholder={school.name}
                          className="block w-full rounded-md border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-danger focus:ring-opacity-40"
                          style={{ height: '40px' }}
                        />
                        {confirmName && confirmName !== school.name && (
                          <p className="text-xs text-danger">Name does not match.</p>
                        )}
                        <Button
                          type="button"
                          variant="danger"
                          onClick={handleDeactivate}
                          disabled={confirmName !== school.name || saving}
                          loading={saving}
                        >
                          {saving ? 'Deactivating...' : 'Deactivate School'}
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-4">
                        <p className="text-sm font-medium text-danger">
                          This school is currently deactivated. Contact support to reactivate.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Switch mode confirmation modal */}
      {switchModeModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-surface rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <h3 className="text-lg font-semibold text-text-primary mb-2">Switch Grading Mode?</h3>
            <p className="text-sm text-text-secondary">
              Switching to {gradingForm.mode === 'PERCENTAGE' ? 'Letter Grades' : 'Percentage'} will
              affect how existing and future grades are displayed. Grade boundaries will need to be
              configured for Letter Grade mode.
            </p>
            <div className="flex gap-3 justify-end mt-6">
              <Button variant="secondary" onClick={() => setSwitchModeModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleModeSwitch}>
                Switch to {gradingForm.mode === 'PERCENTAGE' ? 'Letter Grades' : 'Percentage'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete term confirmation modal */}
      {deleteTermModal !== null && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-surface rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl">
            <h3 className="text-lg font-semibold text-text-primary mb-2">Remove Term?</h3>
            <p className="text-sm text-text-secondary">
              Removing this term may affect existing grades, attendance records, and fee invoices
              that reference it. Consider archiving instead.
            </p>
            <div className="flex gap-3 justify-end mt-6">
              <Button variant="secondary" onClick={() => setDeleteTermModal(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={executeDeleteTerm}>
                Remove Term
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
