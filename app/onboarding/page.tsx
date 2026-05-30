'use client';

import { useState, useEffect, useCallback, useRef, FormEvent } from 'react';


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
    boundaries: [],
    adminFirstName: '',
    adminLastName: '',
    adminEmail: '',
    adminPassword: '',
    confirmPassword: '',
  };
}

function loadSaved(): FormData {
  if (typeof window === 'undefined') return defaultForm();
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    /* ignore */
  }
  return defaultForm();
}

const APP_DOMAIN =
  typeof window !== 'undefined'
    ? localStorage.getItem('APP_DOMAIN') ||
      process.env.NEXT_PUBLIC_APP_DOMAIN ||
      'localhost:3000'
    : 'localhost:3000';

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(loadSaved);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [slugChecking, setSlugChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const slugTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  const updateField = useCallback(
    <K extends keyof FormData>(key: K, value: FormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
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
      slugTimer.current = setTimeout(() => checkSlug(form.slug), 400);
    } else {
      setSlugAvailable(null);
    }
    return () => {
      if (slugTimer.current) clearTimeout(slugTimer.current);
    };
  }, [form.slug, checkSlug]);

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

  function validateStep(stepIndex: number): string | null {
    switch (stepIndex) {
      case 0:
        if (!form.name) return 'School name is required';
        if (!form.address) return 'Address is required';
        if (!form.contactEmail) return 'Contact email is required';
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
        if (!form.academicYear) return 'Academic year is required';
        for (let i = 0; i < form.terms.length; i++) {
          const t = form.terms[i];
          if (!t.name) return `Term ${i + 1} name is required`;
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
            if (!b.label) return `Boundary ${i + 1} label is required`;
            if (b.min === '' || b.max === '')
              return `Boundary ${i + 1} min/max is required`;
          }
        }
        break;
      case 5:
        if (!form.adminFirstName) return 'First name is required';
        if (!form.adminLastName) return 'Last name is required';
        if (!form.adminEmail) return 'Email is required';
        if (!form.adminPassword) return 'Password is required';
        if (form.adminPassword.length < 8) return 'Password must be at least 8 characters';
        if (form.adminPassword !== form.confirmPassword) return 'Passwords do not match';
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
    setStep((s) => Math.min(s + 1, 5));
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
      window.location.href = `http://${json.data.slug}.${APP_DOMAIN}/auth/login`;
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const steps = [
    { label: 'School', title: 'School Details' },
    { label: 'Subdomain', title: 'Choose Your Subdomain' },
    { label: 'Currency', title: 'Select Currency' },
    { label: 'Academic', title: 'Academic Year Setup' },
    { label: 'Grading', title: 'Grading Configuration' },
    { label: 'Admin', title: 'Create Admin Account' },
  ];

  return (
    <div className="rounded-lg bg-white p-8 shadow-md">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Set Up Your School</h1>
        <p className="mt-1 text-sm text-gray-500">Step {step + 1} of {steps.length}</p>
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium ${
                  i < step
                    ? 'bg-blue-600 text-white'
                    : i === step
                    ? 'border-2 border-blue-600 text-blue-600'
                    : 'border-2 border-gray-300 text-gray-400'
                }`}
              >
                {i < step ? '✓' : i + 1}
              </div>
              {i < steps.length - 1 && (
                <div
                  className={`h-0.5 w-8 sm:w-16 mx-1 ${
                    i < step ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        <p className="text-center text-sm font-medium text-gray-700 mt-2">
          {steps[step].title}
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Step 0: School Details */}
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">School Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="e.g. Greenfield International School"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">School Type</label>
              <select
                value={form.type}
                onChange={(e) => updateField('type', e.target.value as FormData['type'])}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="PRIMARY">Primary School</option>
                <option value="SECONDARY">Secondary School</option>
                <option value="BOTH">Both Primary & Secondary</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Address</label>
              <textarea
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
                rows={2}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="School address"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact Email</label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => updateField('contactEmail', e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="admin@school.com"
              />
            </div>
          </div>
        )}

        {/* Step 1: Subdomain */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Subdomain</label>
              <div className="mt-1 flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) =>
                      updateField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                    }
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="greenfield"
                  />
                </div>
                {slugChecking && (
                  <span className="text-sm text-gray-400">Checking...</span>
                )}
                {!slugChecking && slugAvailable === true && form.slug.length >= 2 && (
                  <span className="text-sm text-green-600">Available</span>
                )}
                {!slugChecking && slugAvailable === false && (
                  <span className="text-sm text-red-600">Taken</span>
                )}
              </div>
              <p className="mt-2 text-sm text-gray-500">
                Preview: <span className="font-mono font-medium text-gray-700">{form.slug || '{slug}'}.{APP_DOMAIN}</span>
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Only lowercase letters, numbers, and hyphens.
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Currency */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                School Currency
              </label>
              <p className="text-xs text-gray-500 mb-2">
                All fees and financial records will use this currency.
              </p>
              <select
                value={form.currency}
                onChange={(e) => updateField('currency', e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Step 3: Academic Year */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Academic Year
              </label>
              <input
                type="text"
                value={form.academicYear}
                onChange={(e) => updateField('academicYear', e.target.value)}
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
                {form.terms.map((term, i) => (
                  <div key={i} className="rounded-md border border-gray-200 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">Term {i + 1}</span>
                      {form.terms.length > 1 && (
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
          </div>
        )}

        {/* Step 4: Grading */}
        {step === 4 && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Grading Mode</label>
              <div className="mt-2 flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="gradingMode"
                    value="PERCENTAGE"
                    checked={form.gradingMode === 'PERCENTAGE'}
                    onChange={(e) => updateField('gradingMode', e.target.value as 'PERCENTAGE' | 'LETTER')}
                    className="text-blue-600"
                  />
                  <span className="text-sm text-gray-700">Percentage</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="gradingMode"
                    value="LETTER"
                    checked={form.gradingMode === 'LETTER'}
                    onChange={(e) => updateField('gradingMode', e.target.value as 'PERCENTAGE' | 'LETTER')}
                    className="text-blue-600"
                  />
                  <span className="text-sm text-gray-700">Letter Grades</span>
                </label>
              </div>
            </div>

            {form.gradingMode === 'LETTER' && (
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
                <p className="text-xs text-gray-500 mb-2">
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
          </div>
        )}

        {/* Step 5: Admin Account */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">First Name</label>
                <input
                  type="text"
                  value={form.adminFirstName}
                  onChange={(e) => updateField('adminFirstName', e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Last Name</label>
                <input
                  type="text"
                  value={form.adminLastName}
                  onChange={(e) => updateField('adminLastName', e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                value={form.adminEmail}
                onChange={(e) => updateField('adminEmail', e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="admin@school.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <input
                type="password"
                value={form.adminPassword}
                onChange={(e) => updateField('adminPassword', e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Confirm Password</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Repeat password"
              />
            </div>

            <div className="rounded-md bg-gray-50 p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Summary</h3>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-gray-500">School:</dt>
                  <dd className="text-gray-900">{form.name || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Type:</dt>
                  <dd className="text-gray-900 capitalize">{form.type.toLowerCase().replace('_', ' & ')}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">URL:</dt>
                  <dd className="text-gray-900 font-mono">{form.slug}.{APP_DOMAIN}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Currency:</dt>
                  <dd className="text-gray-900">{form.currency}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Academic Year:</dt>
                  <dd className="text-gray-900">{form.academicYear || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Terms:</dt>
                  <dd className="text-gray-900">{form.terms.length}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Grading:</dt>
                  <dd className="text-gray-900">{form.gradingMode === 'PERCENTAGE' ? 'Percentage' : 'Letter Grades'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-gray-500">Admin:</dt>
                  <dd className="text-gray-900">{form.adminFirstName} {form.adminLastName} ({form.adminEmail})</dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 0}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Previous
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Next
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-green-600 px-6 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              {submitting ? 'Creating School...' : 'Create School'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
