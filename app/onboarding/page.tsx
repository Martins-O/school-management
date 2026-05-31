'use client';

import { useState, useEffect, useCallback, useRef, FormEvent } from 'react';
import { Check, X as XIcon, GraduationCap, BookOpen, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const RESERVED_SLUGS = new Set(['www', 'app', 'admin']);

const CURRENCIES = [
  { code: 'GBP', name: 'British Pound', symbol: '\u00A3', flag: '\uD83C\uDDEC\uD83C\uDDE7' },
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '\uD83C\uDDFA\uD83C\uDDF8' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '\u20A6', flag: '\uD83C\uDDF3\uD83C\uDDEC' },
  { code: 'EUR', name: 'Euro', symbol: '\u20AC', flag: '\uD83C\uDDEA\uD83C\uDDFA' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: '\u20B5', flag: '\uD83C\uDDEC\uD83C\uDDED' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', flag: '\uD83C\uDDF0\uD83C\uDDEA' },
];

const SCHOOL_TYPES = [
  { value: 'PRIMARY', label: 'Primary', icon: BookOpen },
  { value: 'SECONDARY', label: 'Secondary', icon: GraduationCap },
  { value: 'BOTH', label: 'Both', icon: Building2 },
] as const;

const DEFAULT_BOUNDARIES = [
  { label: 'A', min: '70', max: '100' },
  { label: 'B', min: '60', max: '69' },
  { label: 'C', min: '50', max: '59' },
  { label: 'D', min: '40', max: '49' },
  { label: 'F', min: '0', max: '39' },
];

const STEPS = [
  { label: 'School Details' },
  { label: 'Subdomain' },
  { label: 'Currency' },
  { label: 'Academic Year' },
  { label: 'Grading' },
  { label: 'Admin Account' },
];

const STORAGE_KEY = 'onboarding_form';

interface FormData {
  name: string;
  type: 'PRIMARY' | 'SECONDARY' | 'BOTH';
  address: string;
  contactEmail: string;
  slug: string;
  currency: string;
  academicYear: string;
  terms: { name: string; startDate: string; endDate: string }[];
  gradingMode: 'PERCENTAGE' | 'LETTER';
  boundaries: { label: string; min: string; max: string }[];
  adminFirstName: string;
  adminLastName: string;
  adminEmail: string;
  adminPassword: string;
  confirmPassword: string;
  acceptedTos: boolean;
}

function defaultForm(): FormData {
  return {
    name: '',
    type: 'PRIMARY',
    address: '',
    contactEmail: '',
    slug: '',
    currency: 'NGN',
    academicYear: '',
    terms: [{ name: 'Term 1', startDate: '', endDate: '' }],
    gradingMode: 'PERCENTAGE',
    boundaries: DEFAULT_BOUNDARIES.map((b) => ({ ...b })),
    adminFirstName: '',
    adminLastName: '',
    adminEmail: '',
    adminPassword: '',
    confirmPassword: '',
    acceptedTos: false,
  };
}

function loadSaved(): FormData {
  if (typeof window === 'undefined') return defaultForm();
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...defaultForm(), ...parsed };
    }
  } catch {
    /* ignore */
  }
  return defaultForm();
}

const APP_DOMAIN =
  typeof window !== 'undefined'
    ? process.env.NEXT_PUBLIC_APP_DOMAIN || 'localhost:3000'
    : 'localhost:3000';

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(loadSaved);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [slugChecking, setSlugChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);
  const slugTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  const updateField = useCallback(
    <K extends keyof FormData>(key: K, value: FormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const checkSlug = useCallback(async (slug: string) => {
    if (!slug || slug.length < 2) {
      setSlugAvailable(null);
      return;
    }
    setSlugChecking(true);
    try {
      const res = await fetch(`/api/onboarding/check-slug?slug=${encodeURIComponent(slug)}`);
      const json = await res.json();
      if (json.success) {
        setSlugAvailable(json.data.available);
      }
    } catch {
      setSlugAvailable(null);
    } finally {
      setSlugChecking(false);
    }
  }, []);

  useEffect(() => {
    if (slugTimer.current) clearTimeout(slugTimer.current);
    if (form.slug) {
      slugTimer.current = setTimeout(() => checkSlug(form.slug), 500);
    } else {
      setSlugAvailable(null);
    }
    return () => {
      if (slugTimer.current) clearTimeout(slugTimer.current);
    };
  }, [form.slug, checkSlug]);

  function handleSlugChange(value: string) {
    const formatted = value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/\s+/g, '-');
    setForm((prev) => ({ ...prev, slug: formatted }));
  }

  function addTerm() {
    setForm((prev) => ({
      ...prev,
      terms: [...prev.terms, { name: '', startDate: '', endDate: '' }],
    }));
  }

  function updateTerm(index: number, field: string, value: string) {
    setForm((prev) => {
      const terms = [...prev.terms];
      terms[index] = { ...terms[index], [field]: value };
      return { ...prev, terms };
    });
  }

  function removeTerm(index: number) {
    setForm((prev) => ({
      ...prev,
      terms: prev.terms.filter((_, i) => i !== index),
    }));
  }

  function addBoundary() {
    setForm((prev) => ({
      ...prev,
      boundaries: [...prev.boundaries, { label: '', min: '', max: '' }],
    }));
  }

  function updateBoundary(index: number, field: string, value: string) {
    setForm((prev) => {
      const boundaries = [...prev.boundaries];
      boundaries[index] = { ...boundaries[index], [field]: value };
      return { ...prev, boundaries };
    });
  }

  function removeBoundary(index: number) {
    setForm((prev) => ({
      ...prev,
      boundaries: prev.boundaries.filter((_, i) => i !== index),
    }));
  }

  function getPasswordStrength(password: string): { label: string; pct: number; color: string } {
    let score = 0;
    if (password.length >= 8) score += 25;
    if (password.length >= 12) score += 10;
    if (/[a-z]/.test(password)) score += 15;
    if (/[A-Z]/.test(password)) score += 15;
    if (/[0-9]/.test(password)) score += 15;
    if (/[^a-zA-Z0-9]/.test(password)) score += 20;
    const pct = Math.min(score, 100);
    if (pct < 40) return { label: 'Weak', pct, color: 'bg-danger' };
    if (pct < 70) return { label: 'Fair', pct, color: 'bg-warning' };
    if (pct < 90) return { label: 'Good', pct, color: 'bg-primary' };
    return { label: 'Strong', pct, color: 'bg-success' };
  }

  function validateStep(stepIndex: number): string | null {
    switch (stepIndex) {
      case 0:
        if (!form.name.trim()) return 'School name is required';
        if (!form.address.trim()) return 'Address is required';
        if (!form.contactEmail.trim()) return 'Contact email is required';
        break;
      case 1:
        if (!form.slug) return 'Subdomain is required';
        if (!/^[a-z0-9-]+$/.test(form.slug))
          return 'Only lowercase letters, numbers, and hyphens allowed';
        if (slugAvailable === false) return 'This subdomain is already taken';
        if (slugAvailable === null) return 'Please wait for slug availability check';
        break;
      case 2:
        if (!form.currency) return 'Currency is required';
        break;
      case 3:
        if (!form.academicYear.trim()) return 'Academic year is required';
        for (let i = 0; i < form.terms.length; i++) {
          const t = form.terms[i];
          if (!t.name.trim()) return `Term ${i + 1} name is required`;
          if (!t.startDate) return `Term ${i + 1} start date is required`;
          if (!t.endDate) return `Term ${i + 1} end date is required`;
        }
        if (form.terms.length === 0) return 'At least one term is required';
        break;
      case 4:
        if (form.gradingMode === 'LETTER') {
          if (form.boundaries.length === 0) return 'At least one grade boundary is required';
          for (let i = 0; i < form.boundaries.length; i++) {
            const b = form.boundaries[i];
            if (!b.label.trim()) return `Boundary ${i + 1} label is required`;
            if (b.min === '' || b.max === '') return `Boundary ${i + 1} min/max is required`;
          }
        }
        break;
      case 5:
        if (!form.adminFirstName.trim()) return 'First name is required';
        if (!form.adminLastName.trim()) return 'Last name is required';
        if (!form.adminEmail.trim()) return 'Email is required';
        if (!form.adminPassword) return 'Password is required';
        if (form.adminPassword.length < 8) return 'Password must be at least 8 characters';
        if (form.adminPassword !== form.confirmPassword) return 'Passwords do not match';
        if (!form.acceptedTos) return 'You must accept the terms of service';
        break;
    }
    return null;
  }

  function handleNext() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function handleBack() {
    setError('');
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const err = validateStep(5);
    if (err) {
      setError(err);
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          type: form.type,
          address: form.address,
          contactEmail: form.contactEmail,
          slug: form.slug,
          currency: form.currency,
          academicYearConfig: {
            currentYear: form.academicYear,
            terms: form.terms.map((t) => ({
              name: t.name,
              startDate: t.startDate,
              endDate: t.endDate,
            })),
          },
          gradingConfig: {
            mode: form.gradingMode,
            ...(form.gradingMode === 'LETTER'
              ? {
                  boundaries: form.boundaries.map((b) => ({
                    label: b.label,
                    min: Number(b.min),
                    max: Number(b.max),
                  })),
                }
              : {}),
          },
          admin: {
            firstName: form.adminFirstName,
            lastName: form.adminLastName,
            email: form.adminEmail,
            password: form.adminPassword,
          },
        }),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Onboarding failed');
        return;
      }

      sessionStorage.removeItem(STORAGE_KEY);
      setCompleted(true);
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const isReserved = RESERVED_SLUGS.has(form.slug);

  if (completed) {
    return (
      <div className="text-center py-8">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-success-light mb-6">
          <div className="h-10 w-10 rounded-full bg-success flex items-center justify-center">
            <Check className="h-6 w-6 text-white" />
          </div>
        </div>
        <h1 className="font-display text-3xl font-bold text-text-primary mb-2">
          {form.name}
        </h1>
        <p className="text-lg text-text-secondary mb-8">
          Your EduCore account is ready
        </p>
        <Button
          onClick={() => {
            window.location.href = `http://${form.slug}.${APP_DOMAIN}/auth/login`;
          }}
          size="default"
        >
          Go to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Step indicator */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {STEPS.map((s, i) => (
            <div key={s.label} className="flex items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                  i < step
                    ? 'bg-primary text-white'
                    : i === step
                      ? 'border-2 border-primary text-primary'
                      : 'border-2 border-border text-text-muted'
                }`}
              >
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={`ml-2 text-xs font-medium hidden sm:inline ${
                  i <= step ? 'text-text-primary' : 'text-text-muted'
                }`}
              >
                {s.label}
              </span>
              {i < STEPS.length - 1 && (
                <div className={`h-0.5 w-6 sm:w-12 mx-2 ${i < step ? 'bg-primary' : 'bg-border'}`} />
              )}
            </div>
          ))}
        </div>
        <p className="text-sm text-text-muted mt-3">
          Step {step + 1} of {STEPS.length}
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Step 0: School Details */}
        {step === 0 && (
          <div className="space-y-5">
            <Input
              label="School Name"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g. Greenfield International School"
            />
            <div>
              <label className="mb-2 block text-sm font-medium text-text-primary">School Type</label>
              <div className="grid grid-cols-3 gap-3">
                {SCHOOL_TYPES.map((t) => {
                  const Icon = t.icon;
                  const selected = form.type === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => updateField('type', t.value)}
                      className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all ${
                        selected
                          ? 'border-primary bg-primary-light text-primary'
                          : 'border-border text-text-secondary hover:border-primary/40'
                      }`}
                    >
                      <Icon className={`h-6 w-6 ${selected ? 'text-primary' : 'text-text-muted'}`} />
                      <span className="text-sm font-medium">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <Input
              label="Address"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="School address"
            />
            <Input
              label="Contact Email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => updateField('contactEmail', e.target.value)}
              placeholder="admin@school.com"
            />
          </div>
        )}

        {/* Step 1: Subdomain */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">Subdomain</label>
              <div className="relative">
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  className="block w-full rounded-md border border-border px-3 py-2 pr-10 text-sm text-text-primary placeholder-text-muted transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                  style={{ height: '40px' }}
                  placeholder="greenfield"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  {slugChecking ? (
                    <span className="text-xs text-text-muted">...</span>
                  ) : slugAvailable === true && form.slug.length >= 2 ? (
                    <Check className="h-5 w-5 text-success" />
                  ) : slugAvailable === false ? (
                    <XIcon className="h-5 w-5 text-danger" />
                  ) : null}
                </div>
              </div>
              <p className="mt-2 text-sm text-text-muted">
                Your URL:{' '}
                <span className="font-mono font-medium text-text-primary">
                  {form.slug || '{slug}'}.{APP_DOMAIN}
                </span>
              </p>
              {isReserved && (
                <p className="mt-1 text-xs text-warning">
                  This subdomain name is reserved. Please choose another.
                </p>
              )}
              <p className="mt-1 text-xs text-text-muted">
                Only lowercase letters, numbers, and hyphens.
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Currency */}
        {step === 2 && (
          <div>
            <label className="mb-3 block text-sm font-medium text-text-primary">School Currency</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {CURRENCIES.map((c) => {
                const selected = form.currency === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => updateField('currency', c.code)}
                    className={`flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all ${
                      selected
                        ? 'border-primary bg-primary-light text-primary'
                        : 'border-border text-text-secondary hover:border-primary/40'
                    }`}
                  >
                    <span className="text-2xl">{c.flag}</span>
                    <span className="text-lg font-bold">{c.symbol}</span>
                    <span className="text-xs font-medium">{c.name}</span>
                    <span className="text-xs text-text-muted">{c.code}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-text-muted">
              All fees and financial records will use this currency.
            </p>
          </div>
        )}

        {/* Step 3: Academic Year */}
        {step === 3 && (
          <div className="space-y-4">
            <Input
              label="Academic Year"
              value={form.academicYear}
              onChange={(e) => updateField('academicYear', e.target.value)}
              placeholder="e.g. 2025/2026"
            />
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-text-primary">Terms</label>
                {form.terms.length < 4 && (
                  <Button type="button" variant="ghost" size="sm" onClick={addTerm}>
                    + Add Term
                  </Button>
                )}
              </div>
              <div className="space-y-3">
                {form.terms.map((term, i) => (
                  <div key={i} className="rounded-md border border-border p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-text-primary">Term {i + 1}</span>
                      {form.terms.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTerm(i)}
                          className="text-text-muted hover:text-danger text-sm"
                        >
                          <XIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={term.name}
                        onChange={(e) => updateTerm(i, 'name', e.target.value)}
                        placeholder="e.g. Term 1"
                        className="rounded-md border border-border px-2 py-1.5 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                      />
                      <input
                        type="date"
                        value={term.startDate}
                        onChange={(e) => updateTerm(i, 'startDate', e.target.value)}
                        className="rounded-md border border-border px-2 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                      />
                      <input
                        type="date"
                        value={term.endDate}
                        onChange={(e) => updateTerm(i, 'endDate', e.target.value)}
                        className="rounded-md border border-border px-2 py-1.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Grading */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <label className="mb-3 block text-sm font-medium text-text-primary">Grading Mode</label>
              <div className="grid grid-cols-2 gap-3">
                {(['PERCENTAGE', 'LETTER'] as const).map((mode) => {
                  const selected = form.gradingMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateField('gradingMode', mode)}
                      className={`flex flex-col items-center gap-2 rounded-lg border-2 p-5 transition-all ${
                        selected
                          ? 'border-primary bg-primary-light text-primary'
                          : 'border-border text-text-secondary hover:border-primary/40'
                      }`}
                    >
                      <span className="text-lg font-semibold">
                        {mode === 'PERCENTAGE' ? '%' : 'A+'}
                      </span>
                      <span className="text-sm font-medium">
                        {mode === 'PERCENTAGE' ? 'Percentage' : 'Letter Grades'}
                      </span>
                      <span className="text-xs text-text-muted text-center">
                        {mode === 'PERCENTAGE'
                          ? 'Scores stored as numeric percentages'
                          : 'Scores mapped to letter grade boundaries'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {form.gradingMode === 'LETTER' && (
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
                  {form.boundaries.map((b, i) => (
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
                        className="text-text-muted hover:text-danger shrink-0"
                      >
                        <XIcon className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 5: Admin Account */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="First Name"
                value={form.adminFirstName}
                onChange={(e) => updateField('adminFirstName', e.target.value)}
                placeholder="John"
              />
              <Input
                label="Last Name"
                value={form.adminLastName}
                onChange={(e) => updateField('adminLastName', e.target.value)}
                placeholder="Doe"
              />
            </div>
            <Input
              label="Email"
              type="email"
              value={form.adminEmail}
              onChange={(e) => updateField('adminEmail', e.target.value)}
              placeholder="admin@school.com"
            />
            <div>
              <Input
                label="Password"
                type="password"
                value={form.adminPassword}
                onChange={(e) => updateField('adminPassword', e.target.value)}
                placeholder="At least 8 characters"
              />
              {form.adminPassword && (
                <div className="mt-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-background overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${getPasswordStrength(form.adminPassword).color}`}
                        style={{ width: `${getPasswordStrength(form.adminPassword).pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-text-muted">
                      {getPasswordStrength(form.adminPassword).label}
                    </span>
                  </div>
                </div>
              )}
            </div>
            <Input
              label="Confirm Password"
              type="password"
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              placeholder="Repeat password"
            />
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.acceptedTos}
                onChange={(e) => updateField('acceptedTos', e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-sm text-text-secondary">
                I agree to the{' '}
                <span className="text-primary underline cursor-pointer">Terms of Service</span> and{' '}
                <span className="text-primary underline cursor-pointer">Privacy Policy</span>
              </span>
            </label>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between">
          <Button type="button" variant="secondary" onClick={handleBack} disabled={step === 0}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={handleNext}>
              Next
            </Button>
          ) : (
            <Button type="submit" loading={submitting}>
              {submitting ? 'Creating School...' : 'Create School'}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
