'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Check, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';

interface FeeStructure {
  _id: string;
  name: string;
  amount: number;
  currency: string;
}

interface ClassOption {
  _id: string;
  name: string;
}

const STEPS = ['Term', 'Structures', 'Scope', 'Preview'];

export default function GenerateInvoicesPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const router = useRouter();
  const { academicYear: configYear, terms } = useSchoolConfig();

  const [step, setStep] = useState(0);

  const [term, setTerm] = useState('');
  const [academicYear, setAcademicYear] = useState('');

  useEffect(() => {
    if (configYear && !academicYear) {
      setAcademicYear(configYear);
      if (!term && terms.length > 0) setTerm(terms[0].name);
    }
  }, [configYear, terms, academicYear, term]);

  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loadingStructures, setLoadingStructures] = useState(false);

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [scope, setScope] = useState<'ALL' | 'CLASS'>('ALL');
  const [scopeClassId, setScopeClassId] = useState('');

  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<{
    created: number;
    skipped: number;
    totalStructures: number;
    totalStudents: number;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/classes?limit=100')
      .then((r) => r.json())
      .then((j) => { if (j.success) setClasses(j.data.classes); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    if (step === 1 || step === 3) {
      setLoadingStructures(true);
      const params = new URLSearchParams({ term, academicYear, limit: '200' });
      fetch(`/api/finance/fee-structures?${params}`)
        .then((r) => r.json())
        .then((j) => {
          if (j.success) {
            setStructures(j.data.structures);
            if (step === 1 && j.data.structures.length > 0) {
              setSelectedIds(new Set(j.data.structures.map((s: FeeStructure) => s._id)));
            }
          }
        })
        .catch(() => setError('Failed to load fee structures'))
        .finally(() => setLoadingStructures(false));
    }
  }, [step, term, academicYear, isAdmin]);

  function toggleStructure(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(new Set(structures.map((s) => s._id)));
  }

  function deselectAll() {
    setSelectedIds(new Set());
  }

  function canProceed(): boolean {
    if (step === 0) return term.trim().length > 0 && academicYear.trim().length > 0;
    if (step === 1) return selectedIds.size > 0;
    if (step === 2) return scope === 'ALL' || scopeClassId.length > 0;
    return true;
  }

  async function handleGenerate() {
    setError('');
    setGenerating(true);
    try {
      const res = await fetch('/api/finance/fees/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          term,
          academicYear,
          feeStructureIds: Array.from(selectedIds),
          classId: scope === 'CLASS' ? scopeClassId : undefined,
          all: scope === 'ALL',
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Failed to generate');
        return;
      }
      setResult(json.data);
    } catch {
      setError('An error occurred');
    } finally {
      setGenerating(false);
    }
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

  if (result) {
    return (
      <div>
        <h1 className="font-heading text-2xl font-bold text-text-primary mb-6">Generate Invoices</h1>
        <Card className="mb-6">
          <div className="rounded-md bg-success-light p-4 text-sm text-success">
            <p className="font-semibold mb-1">Generation Complete</p>
            <p>
              Created <strong>{result.created}</strong> invoices,{' '}
              <strong>{result.skipped}</strong> already existed (skipped), based on{' '}
              {result.totalStructures} fee structures for {result.totalStudents} students.
            </p>
          </div>
        </Card>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => { setResult(null); setStep(0); }}>
            Start Over
          </Button>
          <Button onClick={() => router.push('/finance/invoices')}>
            View Invoices
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-text-primary mb-6">Generate Invoices</h1>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {/* Step indicators */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                i < step
                  ? 'bg-primary text-on-primary'
                  : i === step
                  ? 'bg-primary-light text-primary'
                  : 'bg-background text-text-muted'
              }`}
            >
              {i < step ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span
              className={`text-sm font-medium hidden sm:inline ${
                i <= step ? 'text-text-primary' : 'text-text-muted'
              }`}
            >
              {label}
            </span>
            {i < STEPS.length - 1 && <div className="w-8 h-px bg-border" />}
          </div>
        ))}
      </div>

      {/* Step 1: Term + Academic Year */}
      {step === 0 && (
        <Card>
          <h2 className="font-heading text-lg font-semibold text-text-primary mb-4">Select Term &amp; Academic Year</h2>
          <div className="max-w-md space-y-4">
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
          </div>
        </Card>
      )}

      {/* Step 2: Fee Structures */}
      {step === 1 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg font-semibold text-text-primary">Select Fee Structures</h2>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={selectAll}>Select All</Button>
              <Button variant="ghost" size="sm" onClick={deselectAll}>Deselect All</Button>
            </div>
          </div>
          {loadingStructures ? (
            <div className="flex items-center gap-2 text-text-muted py-4">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading...
            </div>
          ) : structures.length === 0 ? (
            <p className="text-sm text-text-muted py-4">
              No active fee structures found for {term} {academicYear}.{' '}
              <a href="/finance/structures" className="text-primary underline">Create one</a>.
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {structures.map((s) => (
                <label
                  key={s._id}
                  className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors ${
                    selectedIds.has(s._id)
                      ? 'border-primary bg-primary-light'
                      : 'border-border hover:bg-background'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(s._id)}
                    onChange={() => toggleStructure(s._id)}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-text-primary">{s.name}</p>
                  </div>
                  <p className="text-sm font-semibold text-text-primary">
                    {s.currency} {s.amount.toFixed(2)}
                  </p>
                </label>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Step 3: Scope */}
      {step === 2 && (
        <Card>
          <h2 className="font-heading text-lg font-semibold text-text-primary mb-4">Select Scope</h2>
          <div className="space-y-4 max-w-md">
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 rounded-md border border-border cursor-pointer hover:bg-background">
                <input
                  type="radio"
                  name="scope"
                  checked={scope === 'ALL'}
                  onChange={() => setScope('ALL')}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <span className="text-sm font-medium text-text-primary">All Students</span>
              </label>
              <label className="flex items-center gap-3 p-3 rounded-md border border-border cursor-pointer hover:bg-background">
                <input
                  type="radio"
                  name="scope"
                  checked={scope === 'CLASS'}
                  onChange={() => setScope('CLASS')}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <span className="text-sm font-medium text-text-primary">By Class</span>
              </label>
            </div>
            {scope === 'CLASS' && (
              <Select
                label="Class"
                value={scopeClassId}
                onChange={(e) => setScopeClassId(e.target.value)}
                options={[
                  { value: '', label: 'Select class' },
                  ...classes.map((c) => ({ value: c._id, label: c.name })),
                ]}
              />
            )}
          </div>
        </Card>
      )}

      {/* Step 4: Preview */}
      {step === 3 && (
        <Card>
          <h2 className="font-heading text-lg font-semibold text-text-primary mb-4">Preview</h2>
          <div className="space-y-3">
            <div className="rounded-lg border border-border p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-text-muted">Term:</span>{' '}
                  <span className="font-medium text-text-primary">{term}</span>
                </div>
                <div>
                  <span className="text-text-muted">Academic Year:</span>{' '}
                  <span className="font-medium text-text-primary">{academicYear}</span>
                </div>
                <div>
                  <span className="text-text-muted">Fee Structures:</span>{' '}
                  <span className="font-medium text-text-primary">{selectedIds.size}</span>
                </div>
                <div>
                  <span className="text-text-muted">Scope:</span>{' '}
                  <span className="font-medium text-text-primary">
                    {scope === 'ALL' ? 'All Students' : `Specific Class`}
                  </span>
                </div>
              </div>
            </div>

            {structures.filter((s) => selectedIds.has(s._id)).length > 0 && (
              <div className="rounded-lg border border-border divide-y divide-border">
                {structures
                  .filter((s) => selectedIds.has(s._id))
                  .map((s) => (
                    <div key={s._id} className="flex items-center justify-between px-4 py-2 text-sm">
                      <span className="text-text-primary">{s.name}</span>
                      <span className="font-medium text-text-primary">
                        {s.currency} {s.amount.toFixed(2)}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            <div className="rounded-md bg-warning-light p-3 text-xs text-warning">
              Students with existing invoices for the same fee structure in {term} {academicYear} will be skipped.
            </div>
          </div>
        </Card>
      )}

      {/* Navigation buttons */}
      <div className="mt-6 flex gap-3">
        {step > 0 && (
          <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        )}
        <div className="flex-1" />
        {step < STEPS.length - 1 ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!canProceed()}>
            Next <ArrowRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={handleGenerate} loading={generating}>
            {generating ? 'Generating...' : 'Confirm & Generate'}
          </Button>
        )}
      </div>
    </div>
  );
}
