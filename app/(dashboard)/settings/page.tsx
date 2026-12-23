'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { 
  ShieldAlert, 
  AlertTriangle, 
  Info, 
  Building, 
  Calendar, 
  GraduationCap, 
  Flame, 
  Save, 
  Plus, 
  Trash2, 
  Check, 
  Globe, 
  Coins,
  Bell,
} from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import NotificationSettingsSection from '@/components/modules/settings/NotificationSettingsSection';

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

type Tab = 'profile' | 'academic' | 'grading' | 'notifications' | 'danger';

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

  const TABS: { key: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'profile', label: 'School Profile', icon: Building },
    { key: 'academic', label: 'Academic Year', icon: Calendar },
    { key: 'grading', label: 'Grading System', icon: GraduationCap },
    { key: 'notifications', label: 'Notifications', icon: Bell },
    { key: 'danger', label: 'Danger Zone', icon: Flame },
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
    setGradingForm(() => ({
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
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="space-y-4 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-text-secondary">Retrieving school configuration...</p>
        </div>
      </div>
    );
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
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Header and Slug info */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div>
          <h1 className="font-heading text-3xl font-black text-text-primary tracking-tight">School Settings</h1>
          <p className="text-sm text-text-secondary">Configure workspace profile, term timelines, and grading logic.</p>
        </div>
        <div className="flex items-center gap-2 self-start rounded-full bg-primary/5 px-3.5 py-1.5 border border-primary/10">
          <Globe className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-bold font-mono text-primary">{school.slug}.localhost:3000</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Navigation Sidebar */}
        <div className="lg:col-span-1">
          <nav className="flex flex-row lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0 scrollbar-none">
            {TABS.map((tab) => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => { setActiveTab(tab.key); setMessage(null); }}
                  className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-2xl text-sm font-bold tracking-tight whitespace-nowrap transition-all duration-300 ${
                    isActive
                      ? 'bg-primary text-on-primary shadow-lg shadow-primary/20 scale-[1.02]'
                      : tab.key === 'danger'
                        ? 'text-danger hover:bg-danger/5 hover:text-danger-hover'
                        : 'text-text-secondary hover:bg-background hover:shadow-xs hover:border-border border border-transparent'
                  }`}
                >
                  <TabIcon className={`h-4.5 w-4.5 ${isActive ? 'text-on-primary' : tab.key === 'danger' ? 'text-danger' : 'text-text-secondary'}`} />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3">
          
          {message && (
            <div
              className={`mb-6 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium tracking-tight animate-in fade-in slide-in-from-top-2 duration-300 border ${
                message.type === 'success' 
                  ? 'bg-success/5 text-success border-success/10' 
                  : 'bg-danger/5 text-danger border-danger/10'
              }`}
            >
              {message.type === 'success' ? <Check className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
              {message.text}
            </div>
          )}

          <div className="relative bg-surface border border-border/80 rounded-3xl p-6 md:p-8 shadow-xs hover:shadow-md transition-all duration-300">
            
            {/* School Profile */}
            {activeTab === 'profile' && (
              <form onSubmit={handleProfileSubmit} className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-text-primary mb-1">School Profile</h2>
                  <p className="text-xs text-text-secondary mb-6">General identity details for your educational institute.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Input
                    label="School Name"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    className="font-medium"
                  />
                  <div>
                    <label className="mb-1.5 block text-xs uppercase font-extrabold tracking-wider text-text-secondary">School Type</label>
                    <div className="flex h-[40px] items-center gap-3 px-3.5 bg-background border border-border/60 rounded-xl">
                      <Badge variant={getTypeBadgeVariant(school.type)}>
                        {school.type === 'BOTH' ? 'Primary & Secondary' : school.type.charAt(0) + school.type.slice(1).toLowerCase()}
                      </Badge>
                      <span className="text-[11px] text-text-muted">Fixed type</span>
                    </div>
                  </div>
                </div>

                <Textarea
                  label="Address"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                  rows={2}
                  className="font-medium"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Input
                    label="Contact Email"
                    type="email"
                    value={profileForm.contactEmail}
                    onChange={(e) => setProfileForm((p) => ({ ...p, contactEmail: e.target.value }))}
                    className="font-medium"
                  />
                  <div>
                    <label className="mb-1.5 block text-xs uppercase font-extrabold tracking-wider text-text-secondary">Subdomain</label>
                    <div className="flex items-center gap-2 relative">
                      <div className="absolute left-3.5 text-text-muted">
                        <Globe className="h-4 w-4" />
                      </div>
                      <input
                        type="text"
                        value={school.slug}
                        disabled
                        className="block w-full rounded-xl border border-border bg-background pl-10 pr-10 py-2 text-sm text-text-muted cursor-not-allowed font-medium font-mono"
                        style={{ height: '40px' }}
                      />
                      <div className="absolute right-3 group cursor-help">
                        <Info className="h-4 w-4 text-text-muted shrink-0" />
                        <div className="absolute bottom-full mb-2 right-0 hidden group-hover:block bg-surface border border-border text-text-secondary text-xs rounded-xl px-3 py-2 w-56 shadow-lg z-10 leading-normal">
                          The subdomain slug is locked post-onboarding to ensure routing integrity.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs uppercase font-extrabold tracking-wider text-text-secondary">Billing Currency</label>
                  <div className="flex items-center gap-2 relative">
                    <div className="absolute left-3.5 text-text-muted">
                      <Coins className="h-4 w-4" />
                    </div>
                    <input
                      type="text"
                      value={`${school.currency}`}
                      disabled
                      className="block w-full rounded-xl border border-border bg-background pl-10 pr-3 py-2 text-sm text-text-muted cursor-not-allowed font-bold font-mono"
                      style={{ height: '40px' }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-text-muted">Currency structure cannot be modified dynamically.</p>
                </div>

                <div className="flex justify-end pt-4 border-t border-border/60">
                  <Button type="submit" loading={saving} className="rounded-xl px-6 font-bold shadow-md shadow-primary/10">
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? 'Updating...' : 'Save Profile Changes'}
                  </Button>
                </div>
              </form>
            )}

            {/* Academic Year */}
            {activeTab === 'academic' && (
              <form onSubmit={handleAcademicSubmit} className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-text-primary mb-1">Academic Year Configuration</h2>
                  <p className="text-xs text-text-secondary mb-6">Manage the active academic calendar boundaries and terms.</p>
                </div>

                <Input
                  label="Current Academic Year"
                  value={yearForm.currentYear}
                  onChange={(e) => setYearForm((p) => ({ ...p, currentYear: e.target.value }))}
                  placeholder="e.g. 2025/2026"
                  className="font-medium"
                />

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Academic Terms</label>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      onClick={addTerm}
                      className="text-primary hover:bg-primary/5 rounded-xl font-bold"
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add Term
                    </Button>
                  </div>

                  <div className="space-y-3.5">
                    {yearForm.terms.map((term, i) => (
                      <div key={i} className="rounded-2xl border border-border/80 p-4 bg-background/40 hover:bg-background/80 transition-colors duration-200">
                        <div className="flex items-center justify-between mb-3 border-b border-border/40 pb-2">
                          <span className="text-sm font-extrabold text-primary font-mono">#0{i + 1} Calendar Frame</span>
                          {yearForm.terms.length > 1 && (
                            <button
                              type="button"
                              onClick={() => confirmDeleteTerm(i)}
                              className="text-xs font-bold text-text-muted hover:text-danger transition-colors flex items-center gap-1.5"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <input
                              type="text"
                              value={term.name}
                              onChange={(e) => updateTerm(i, 'name', e.target.value)}
                              placeholder="e.g. Term 1"
                              className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                              style={{ height: '40px' }}
                            />
                          </div>
                          <div>
                            <input
                              type="date"
                              value={term.startDate}
                              onChange={(e) => updateTerm(i, 'startDate', e.target.value)}
                              className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                              style={{ height: '40px' }}
                            />
                          </div>
                          <div>
                            <input
                              type="date"
                              value={term.endDate}
                              onChange={(e) => updateTerm(i, 'endDate', e.target.value)}
                              className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary font-medium"
                              style={{ height: '40px' }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-border/60">
                  <Button type="submit" loading={saving} className="rounded-xl px-6 font-bold shadow-md shadow-primary/10">
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? 'Updating...' : 'Save Calendar Config'}
                  </Button>
                </div>
              </form>
            )}

            {/* Grading */}
            {activeTab === 'grading' && (
              <form onSubmit={handleGradingSubmit} className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-text-primary mb-1">Grading Structure</h2>
                  <p className="text-xs text-text-secondary mb-6">Select active calculation matrix mode and grade brackets.</p>
                </div>

                <div className="rounded-2xl border border-border bg-background/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[11px] uppercase font-extrabold tracking-wider text-text-muted">Selected Evaluation Scheme</span>
                    <div className="flex items-center gap-2">
                      <Badge variant="primary">
                        {gradingForm.mode === 'PERCENTAGE' ? 'Percentage Score Mode' : 'Letter Bracket Mode'}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setSwitchModeModal(true)}
                    className="font-bold border-border/80 hover:bg-background hover:shadow-xs rounded-xl"
                  >
                    Switch Scale System
                  </Button>
                </div>

                {gradingForm.mode === 'LETTER' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">Grade boundaries</label>
                        <p className="text-[11px] text-text-muted mt-0.5">Map performance scores out of 100 to letters.</p>
                      </div>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        onClick={addBoundary}
                        className="text-primary hover:bg-primary/5 rounded-xl font-bold"
                      >
                        <Plus className="mr-1 h-4 w-4" />
                        Add Bracket
                      </Button>
                    </div>

                    <div className="space-y-2.5">
                      {gradingForm.boundaries.map((b, i) => (
                        <div key={i} className="flex items-center gap-3 p-2 bg-background/50 rounded-2xl border border-border/40 hover:border-primary/20 transition-all duration-200">
                          <input
                            type="text"
                            value={b.label}
                            onChange={(e) => updateBoundary(i, 'label', e.target.value)}
                            placeholder="e.g. A"
                            className="w-20 rounded-xl border border-border px-3 py-1.5 text-center text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary font-bold uppercase"
                            style={{ height: '40px' }}
                          />
                          <div className="flex items-center gap-2 flex-1 justify-end">
                            <input
                              type="number"
                              value={b.min}
                              onChange={(e) => updateBoundary(i, 'min', e.target.value)}
                              placeholder="Min"
                              className="w-24 rounded-xl border border-border px-3 py-1.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary font-medium font-mono"
                              style={{ height: '40px' }}
                            />
                            <span className="text-xs font-extrabold text-text-muted font-mono">→</span>
                            <input
                              type="number"
                              value={b.max}
                              onChange={(e) => updateBoundary(i, 'max', e.target.value)}
                              placeholder="Max"
                              className="w-24 rounded-xl border border-border px-3 py-1.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary font-medium font-mono"
                              style={{ height: '40px' }}
                            />
                            <button
                              type="button"
                              onClick={() => removeBoundary(i)}
                              className="text-text-muted hover:text-danger p-2 transition-colors shrink-0"
                            >
                              <Trash2 className="h-4.5 w-4.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-4 border-t border-border/60">
                  <Button type="submit" loading={saving} className="rounded-xl px-6 font-bold shadow-md shadow-primary/10">
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? 'Updating...' : 'Save Matrix Config'}
                  </Button>
                </div>
              </form>
            )}

            {/* Notifications */}
            {activeTab === 'notifications' && (
              <NotificationSettingsSection />
            )}

            {/* Danger Zone */}
            {activeTab === 'danger' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-danger mb-1">Danger Zone</h2>
                  <p className="text-xs text-text-secondary mb-6">Irreversible structural status operations.</p>
                </div>

                <div className="rounded-3xl border border-danger/20 bg-danger/[0.02] p-6 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-danger/10 text-danger">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-md font-extrabold text-danger tracking-tight">Deactivate School Account</h3>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        This action will immediately <strong className="text-danger">block access for all portals</strong> under the 
                        school entity <strong className="font-semibold text-text-primary">{school.name}</strong>. Teachers, 
                        staff, and admin will be logged out.
                      </p>
                    </div>
                  </div>

                  {school.isActive ? (
                    <div className="space-y-4 pt-4 border-t border-danger/10">
                      <div className="space-y-1.5">
                        <label className="block text-xs uppercase font-extrabold tracking-wider text-text-secondary">
                          Type <code className="font-mono bg-danger/5 px-2 py-0.5 rounded text-danger font-bold">{school.name}</code> to authorize:
                        </label>
                        <input
                          type="text"
                          value={confirmName}
                          onChange={(e) => setConfirmName(e.target.value)}
                          placeholder={school.name}
                          className="block w-full rounded-xl border border-border px-3.5 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-danger font-medium"
                          style={{ height: '40px' }}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="danger"
                        onClick={handleDeactivate}
                        disabled={confirmName !== school.name || saving}
                        loading={saving}
                        className="rounded-xl px-5 font-bold shadow-md shadow-danger/10"
                      >
                        {saving ? 'Processing...' : 'Deactivate School Entity'}
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-danger/10 px-4 py-3 text-sm font-semibold text-danger">
                      This school tenant is archived/deactivated. Please contact structural operations support.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Switch mode confirmation modal */}
      {switchModeModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div className="bg-surface rounded-3xl p-6 max-w-md w-full mx-4 shadow-xl border border-border/60 animate-in zoom-in-95 duration-200">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-text-primary mb-2">Switch Evaluation Framework?</h3>
            <p className="text-xs text-text-secondary leading-relaxed mb-6">
              Switching from {gradingForm.mode === 'PERCENTAGE' ? 'Percentage Score Mode' : 'Letter Bracket Mode'} to {gradingForm.mode === 'PERCENTAGE' ? 'Letter Grades' : 'Percentage'} will re-map visual score representations on report cards. Existing scores are stored as raw numbers and remain secure.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setSwitchModeModal(false)} className="rounded-xl font-bold border-border/80">
                Cancel
              </Button>
              <Button onClick={handleModeSwitch} className="rounded-xl font-bold">
                Confirm System Switch
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete term confirmation modal */}
      {deleteTermModal !== null && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div className="bg-surface rounded-3xl p-6 max-w-sm w-full mx-4 shadow-xl border border-border/60 animate-in zoom-in-95 duration-200">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-danger/10 text-danger mb-4">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-text-primary mb-2">Archive Term Calendar Frame?</h3>
            <p className="text-xs text-text-secondary leading-relaxed mb-6">
              Removing this calendar frame might detach grade registers and attendance grids mapped to it. Confirm if this term slot is truly empty.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setDeleteTermModal(null)} className="rounded-xl font-bold border-border/80">
                Cancel
              </Button>
              <Button variant="danger" onClick={executeDeleteTerm} className="rounded-xl font-bold">
                Confirm Removal
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
