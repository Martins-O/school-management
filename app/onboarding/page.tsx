'use client';

import { useState, useEffect, useCallback, useRef, FormEvent } from 'react';
import { Check, GraduationCap, BookOpen, Building2, MapPin, Mail, Globe, Coins, Calendar, Award, User, Lock, ArrowRight, ArrowLeft, ChevronRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StepSchoolDetails } from '@/components/modules/onboarding/StepSchoolDetails';
import { StepDomain } from '@/components/modules/onboarding/StepDomain';
import { StepCurrency } from '@/components/modules/onboarding/StepCurrency';
import { StepAcademicYear } from '@/components/modules/onboarding/StepAcademicYear';
import { StepGrading } from '@/components/modules/onboarding/StepGrading';
import { StepAdmin } from '@/components/modules/onboarding/StepAdmin';
import type { FormData } from '@/components/modules/onboarding/types';
import type { SchoolTypeOption, CurrencyOption } from '@/components/modules/onboarding/types';

const SCHOOL_TYPES: readonly SchoolTypeOption[] = [
  { value: 'PRIMARY', label: 'Primary School', icon: BookOpen, desc: 'Foundational learning & metrics' },
  { value: 'SECONDARY', label: 'Secondary School', icon: GraduationCap, desc: 'Advanced subjects & GPA boundaries' },
  { value: 'BOTH', label: 'Combined (Both)', icon: Building2, desc: 'Seamless K-12 style administration' },
];

const CURRENCIES: readonly CurrencyOption[] = [
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', flag: '🇳🇬' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵', flag: '🇬🇭' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', flag: '🇰🇪' },
];

const DEFAULT_BOUNDARIES = [
  { label: 'A', min: '70', max: '100' },
  { label: 'B', min: '60', max: '69' },
  { label: 'C', min: '50', max: '59' },
  { label: 'D', min: '40', max: '49' },
  { label: 'F', min: '0', max: '39' },
];

const STEPS = [
  { label: 'School Details', sub: 'Profile setup', title: 'Setting Up Your School Profile', desc: 'Your profile forms the foundation of your school\'s digital identity. It governs how reports, invoices, and legal records display.', tips: [{ title: 'Official Branding', text: 'Use your legal school name for matching governmental and report card records.' }, { title: 'Type-Specific Features', text: 'School type configures default cohort pathways and grading structures.' }] },
  { label: 'Subdomain', sub: 'Portal web address', title: 'Your Unique Subdomain', desc: 'This will be the primary web address where teachers, admins, and students access your school\'s portal.', tips: [{ title: 'Keep it Simple', text: 'Choose a short, memorable, and clean slug (e.g. "greenfield" instead of "greenfield-primary-london").' }, { title: 'Permanent Identity', text: 'This serves as your secure database tenant key and cannot be modified after setup.' }] },
  { label: 'Currency', sub: 'Base financial unit', title: 'Global Financial Configuration', desc: 'All fees, invoices, salary payouts, and financial transactions inside your tenant will operate under this currency.', tips: [{ title: 'Accounting Precision', text: 'Run your billing directly in your local currency to avoid complex conversion factors.' }, { title: 'Permanent Choice', text: 'To prevent historic ledger corruption, currency settings are locked post-onboarding.' }] },
  { label: 'Academic Year', sub: 'Term durations', title: 'Term & Session Planning', desc: 'Configure your active academic year and terms. We automatically prepare class schedules and grade books for these term periods.', tips: [{ title: 'Logical Progressions', text: 'Double check that your Term start and end dates follow chronological ordering.' }, { title: 'Data Partitioning', text: 'Grades, attendance, and fee installments are separated and archived per term.' }] },
  { label: 'Grading', sub: 'Assessment model', title: 'Grading & Assessment Framework', desc: 'Define how teachers enter and calculate performance scores. You can map numerical scores directly to letter grades.', tips: [{ title: 'Raw Storage', text: 'Regardless of mode, raw numeric marks are stored, meaning you can switch configurations at any time.' }, { title: 'Boundary Intervals', text: 'Make sure boundaries cover all integers from 0 to 100 with no overlaps or missing gaps.' }] },
  { label: 'Admin Account', sub: 'Super-admin credentials', title: 'Secure Administrator Account', desc: 'This is the ultimate master account. It has unconditional administrative rights across the entire tenant.', tips: [{ title: 'Staff Provisioning', text: 'You will use this account to onboard teachers, registrars, and academic heads.' }, { title: 'Security Standard', text: 'Ensure you use a strong password with a mix of letters, numbers, and symbols.' }] },
];

const STORAGE_KEY = 'onboarding_form';

function defaultForm(): FormData {
  return {
    name: '', type: 'PRIMARY', address: '', contactEmail: '', slug: '', currency: 'NGN',
    academicYear: '', terms: [{ name: 'Term 1', startDate: '', endDate: '' }],
    gradingMode: 'PERCENTAGE', boundaries: DEFAULT_BOUNDARIES.map((b) => ({ ...b })),
    adminFirstName: '', adminLastName: '', adminEmail: '', adminPassword: '', confirmPassword: '', acceptedTos: false,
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
  } catch { /* ignore */ }
  return defaultForm();
}

const APP_DOMAIN = typeof window !== 'undefined' ? process.env.NEXT_PUBLIC_APP_DOMAIN || 'localhost:3000' : 'localhost:3000';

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

  const updateField = useCallback(<K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const checkSlug = useCallback(async (slug: string) => {
    if (!slug || slug.length < 2) { setSlugAvailable(null); return; }
    setSlugChecking(true);
    try {
      const res = await fetch(`/api/onboarding/check-slug?slug=${encodeURIComponent(slug)}`);
      const json = await res.json();
      if (json.success) setSlugAvailable(json.data.available);
    } catch { setSlugAvailable(null); }
    finally { setSlugChecking(false); }
  }, []);

  useEffect(() => {
    if (slugTimer.current) clearTimeout(slugTimer.current);
    if (form.slug) slugTimer.current = setTimeout(() => checkSlug(form.slug), 500);
    else setSlugAvailable(null);
    return () => { if (slugTimer.current) clearTimeout(slugTimer.current); };
  }, [form.slug, checkSlug]);

  function handleSlugChange(value: string) {
    const formatted = value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/\s+/g, '-');
    setForm((prev) => ({ ...prev, slug: formatted }));
  }

  function addTerm() { setForm((prev) => ({ ...prev, terms: [...prev.terms, { name: '', startDate: '', endDate: '' }] })); }
  function updateTerm(index: number, field: string, value: string) { setForm((prev) => { const terms = [...prev.terms]; terms[index] = { ...terms[index], [field]: value }; return { ...prev, terms }; }); }
  function removeTerm(index: number) { setForm((prev) => ({ ...prev, terms: prev.terms.filter((_, i) => i !== index) })); }
  function addBoundary() { setForm((prev) => ({ ...prev, boundaries: [...prev.boundaries, { label: '', min: '', max: '' }] })); }
  function updateBoundary(index: number, field: string, value: string) { setForm((prev) => { const boundaries = [...prev.boundaries]; boundaries[index] = { ...boundaries[index], [field]: value }; return { ...prev, boundaries }; }); }
  function removeBoundary(index: number) { setForm((prev) => ({ ...prev, boundaries: prev.boundaries.filter((_, i) => i !== index) })); }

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
        if (!/^[a-z0-9-]+$/.test(form.slug)) return 'Only lowercase letters, numbers, and hyphens allowed';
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
    if (err) { setError(err); return; }
    setError('');
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function handleBack() { setError(''); setStep((s) => Math.max(s - 1, 0)); }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    for (let i = 0; i <= 5; i++) {
      const err = validateStep(i);
      if (err) { setError(err); setStep(i); return; }
    }
    setSubmitting(true); setError('');
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name, type: form.type, address: form.address, contactEmail: form.contactEmail,
          slug: form.slug, currency: form.currency,
          academicYearConfig: { currentYear: form.academicYear, terms: form.terms.map((t) => ({ name: t.name, startDate: t.startDate, endDate: t.endDate })) },
          gradingConfig: { mode: form.gradingMode, ...(form.gradingMode === 'LETTER' ? { boundaries: form.boundaries.map((b) => ({ label: b.label, min: Number(b.min), max: Number(b.max) })) } : {}) },
          admin: { firstName: form.adminFirstName, lastName: form.adminLastName, email: form.adminEmail, password: form.adminPassword },
        }),
      });
      if (!res.ok) {
        let msg = 'Onboarding failed';
        try { const json = await res.json(); msg = json.error || msg; } catch (e) { console.error('Failed to parse error response', e); }
        setError(msg); return;
      }
      const json = await res.json();
      if (!json.success) { setError(json.error || 'Onboarding failed'); return; }
      sessionStorage.removeItem(STORAGE_KEY); setCompleted(true);
    } catch (err) {
      if (err instanceof TypeError && err.message === 'Failed to fetch') {
        setError('Network error — check your connection or disable browser extensions (crypto wallets) that may interfere.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    }
    finally { setSubmitting(false); }
  }

  const currentStepInfo = STEPS[step];

  if (completed) {
    return (
      <div className="text-center py-12 px-6 bg-white rounded-3xl border border-border shadow-lg max-w-lg mx-auto">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-success/10 mb-6">
          <div className="h-16 w-16 rounded-full bg-success flex items-center justify-center shadow-md">
            <Check className="h-10 w-10 text-white" />
          </div>
        </div>
        <h1 className="font-display text-3xl font-extrabold text-text-primary mb-3">{form.name}</h1>
        <p className="text-lg text-text-secondary mb-8">Your custom EduCore portal has been successfully provisioned.</p>
        <Button onClick={() => { window.location.href = `http://${form.slug}.${APP_DOMAIN}/auth/login`; }} size="lg" className="w-full flex items-center justify-center gap-2">
          <span>Go to Administrative Dashboard</span><ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      <div className="hidden lg:flex lg:w-[38%] bg-primary flex-col justify-between p-12 text-white relative overflow-hidden shrink-0 min-h-screen">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-white" />
          <div className="absolute bottom-20 right-10 w-56 h-56 rounded-full bg-white" />
        </div>
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm shadow-sm">
            <span className="text-xl font-black text-white">E</span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight leading-none">EduCore</h1>
            <span className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1 block">SaaS Platform</span>
          </div>
        </div>
        <div className="relative z-10 my-auto py-8 max-w-md space-y-6">
          <div className="inline-flex p-3 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 text-white shadow-inner">
            {step === 0 && <Building2 className="h-7 w-7" />}
            {step === 1 && <Globe className="h-7 w-7" />}
            {step === 2 && <Coins className="h-7 w-7" />}
            {step === 3 && <Calendar className="h-7 w-7" />}
            {step === 4 && <Award className="h-7 w-7" />}
            {step === 5 && <ShieldCheck className="h-7 w-7" />}
          </div>
          <div>
            <span className="text-[10px] uppercase font-extrabold tracking-widest text-white/50 block mb-1">Onboarding Guide</span>
            <h2 className="text-3xl font-extrabold tracking-tight leading-tight text-white">{currentStepInfo.title}</h2>
            <p className="text-sm text-white/80 leading-relaxed mt-3">{currentStepInfo.desc}</p>
          </div>
          <div className="pt-6 border-t border-white/10 space-y-4">
            <span className="text-xs uppercase font-extrabold tracking-wider text-white/70 block">Setup Best Practices</span>
            {currentStepInfo.tips.map((tip, index) => (
              <div key={index} className="flex gap-3 bg-white/5 backdrop-blur-xs p-3 rounded-xl border border-white/10 shadow-xs">
                <div className="h-5 w-5 rounded-full bg-white/20 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 shadow-sm">{index + 1}</div>
                <div>
                  <span className="text-xs font-bold text-white block">{tip.title}</span>
                  <span className="text-xs text-white/70 leading-relaxed mt-0.5 block">{tip.text}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 pt-6 border-t border-white/10 space-y-4">
          <div className="flex items-center justify-between text-xs text-white/60">
            <span>Step {step + 1} of {STEPS.length} completed</span>
            <span className="font-bold">{Math.round(((step + 1) / STEPS.length) * 100)}% Complete</span>
          </div>
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full transition-all duration-500 ease-out shadow-sm" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>
          <div className="flex items-center gap-2 text-xs text-white/70 pt-1">
            <ShieldCheck className="h-4 w-4 text-white/80 shrink-0" />
            <span>FERPA & GDPR compliant data isolation layer</span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center bg-background p-6 sm:p-12 lg:p-16 min-h-screen overflow-y-auto w-full">
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white font-black shadow-sm">E</div>
          <span className="font-display text-xl font-bold text-text-primary">EduCore</span>
        </div>

        <div className="w-full max-w-xl space-y-6">
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-border shadow-xs">
            <div className="flex items-center justify-between overflow-x-auto pb-1 scrollbar-none">
              {STEPS.map((s, i) => (
                <div key={s.label} className="flex items-center shrink-0">
                  <button type="button" onClick={() => { if (i < step) setStep(i); }} disabled={i >= step} className="flex items-center text-left focus:outline-none disabled:cursor-not-allowed group">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold transition-all ${i < step ? 'bg-primary text-white shadow-sm shadow-primary/20' : i === step ? 'border-2 border-primary text-primary bg-primary/5 shadow-inner' : 'border-2 border-border text-text-muted hover:border-text-muted/50'}`}>
                      {i < step ? <Check className="h-4 w-4" /> : i + 1}
                    </div>
                  </button>
                  {i < STEPS.length - 1 && <ChevronRight className={`h-4 w-4 mx-2 shrink-0 ${i < step ? 'text-primary' : 'text-border'}`} />}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/60">
              <div>
                <span className="text-[10px] uppercase font-bold text-text-muted">Step {step + 1} of {STEPS.length}</span>
                <span className="font-display text-sm font-bold text-text-primary block">{currentStepInfo.label}</span>
              </div>
              <span className="text-xs text-text-secondary bg-primary-light px-2.5 py-1 rounded-full font-bold">{currentStepInfo.sub}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-danger/5 border border-danger/20 p-4 text-sm text-danger flex items-start gap-3 shadow-xs">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold">Please check your input</h4>
                <p className="mt-1 opacity-90">{error}</p>
              </div>
            </div>
          )}

          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-border shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-6">
              {step === 0 && <StepSchoolDetails form={form} updateField={updateField} schoolTypes={SCHOOL_TYPES} />}

              {step === 1 && <StepDomain form={form} slugChecking={slugChecking} slugAvailable={slugAvailable} handleSlugChange={handleSlugChange} appDomain={APP_DOMAIN} />}

              {step === 2 && <StepCurrency form={form} updateField={updateField} currencies={CURRENCIES} />}

              {step === 3 && <StepAcademicYear form={form} updateField={updateField} addTerm={addTerm} updateTerm={updateTerm} removeTerm={removeTerm} />}

              {step === 4 && <StepGrading form={form} updateField={updateField} addBoundary={addBoundary} updateBoundary={updateBoundary} removeBoundary={removeBoundary} />}

              {step === 5 && <StepAdmin form={form} updateField={updateField} getPasswordStrength={getPasswordStrength} />}

              <div className="mt-8 pt-6 border-t border-border flex items-center justify-between">
                <Button type="button" variant="secondary" onClick={handleBack} disabled={step === 0} className="flex items-center gap-2">
                  <ArrowLeft className="h-4 w-4" /><span>Back</span>
                </Button>
                {step < STEPS.length - 1 ? (
                  <Button type="button" onClick={handleNext} className="flex items-center gap-2">
                    <span>Next Step</span><ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="submit" loading={submitting} className="flex items-center gap-2 bg-success hover:bg-success-dark text-white border-none shadow-md shadow-success/20">
                    <ShieldCheck className="h-4 w-4" />
                    <span>{submitting ? 'Provisioning Tenant...' : 'Initialize School Instance'}</span>
                  </Button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
