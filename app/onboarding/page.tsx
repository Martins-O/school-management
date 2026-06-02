'use client';

import { useState, useEffect, useCallback, useRef, FormEvent } from 'react';
import { 
  Check, 
  X as XIcon, 
  GraduationCap, 
  BookOpen, 
  Building2, 
  MapPin, 
  Mail, 
  Globe, 
  Coins, 
  Calendar, 
  Award, 
  User, 
  Lock, 
  ArrowRight, 
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const RESERVED_SLUGS = new Set(['www', 'app', 'admin']);

const CURRENCIES = [
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', flag: '🇳🇬' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵', flag: '🇬🇭' },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', flag: '🇰🇪' },
];

const SCHOOL_TYPES = [
  { 
    value: 'PRIMARY', 
    label: 'Primary School', 
    icon: BookOpen,
    desc: 'Foundational learning & metrics'
  },
  { 
    value: 'SECONDARY', 
    label: 'Secondary School', 
    icon: GraduationCap,
    desc: 'Advanced subjects & GPA boundaries'
  },
  { 
    value: 'BOTH', 
    label: 'Combined (Both)', 
    icon: Building2,
    desc: 'Seamless K-12 style administration'
  },
] as const;

const DEFAULT_BOUNDARIES = [
  { label: 'A', min: '70', max: '100' },
  { label: 'B', min: '60', max: '69' },
  { label: 'C', min: '50', max: '59' },
  { label: 'D', min: '40', max: '49' },
  { label: 'F', min: '0', max: '39' },
];

const STEPS = [
  { 
    label: 'School Details', 
    sub: 'Profile setup',
    title: 'Setting Up Your School Profile',
    desc: 'Your profile forms the foundation of your school\'s digital identity. It governs how reports, invoices, and legal records display.',
    tips: [
      { title: 'Official Branding', text: 'Use your legal school name for matching governmental and report card records.' },
      { title: 'Type-Specific Features', text: 'School type configures default cohort pathways and grading structures.' }
    ]
  },
  { 
    label: 'Subdomain', 
    sub: 'Portal web address',
    title: 'Your Unique Subdomain',
    desc: 'This will be the primary web address where teachers, admins, and students access your school\'s portal.',
    tips: [
      { title: 'Keep it Simple', text: 'Choose a short, memorable, and clean slug (e.g. "greenfield" instead of "greenfield-primary-london").' },
      { title: 'Permanent Identity', text: 'This serves as your secure database tenant key and cannot be modified after setup.' }
    ]
  },
  { 
    label: 'Currency', 
    sub: 'Base financial unit',
    title: 'Global Financial Configuration',
    desc: 'All fees, invoices, salary payouts, and financial transactions inside your tenant will operate under this currency.',
    tips: [
      { title: 'Accounting Precision', text: 'Run your billing directly in your local currency to avoid complex conversion factors.' },
      { title: 'Permanent Choice', text: 'To prevent historic ledger corruption, currency settings are locked post-onboarding.' }
    ]
  },
  { 
    label: 'Academic Year', 
    sub: 'Term durations',
    title: 'Term & Session Planning',
    desc: 'Configure your active academic year and terms. We automatically prepare class schedules and grade books for these term periods.',
    tips: [
      { title: 'Logical Progressions', text: 'Double check that your Term start and end dates follow chronological ordering.' },
      { title: 'Data Partitioning', text: 'Grades, attendance, and fee installments are separated and archived per term.' }
    ]
  },
  { 
    label: 'Grading', 
    sub: 'Assessment model',
    title: 'Grading & Assessment Framework',
    desc: 'Define how teachers enter and calculate performance scores. You can map numerical scores directly to letter grades.',
    tips: [
      { title: 'Raw Storage', text: 'Regardless of mode, raw numeric marks are stored, meaning you can switch configurations at any time.' },
      { title: 'Boundary Intervals', text: 'Make sure boundaries cover all integers from 0 to 100 with no overlaps or missing gaps.' }
    ]
  },
  { 
    label: 'Admin Account', 
    sub: 'Super-admin credentials',
    title: 'Secure Administrator Account',
    desc: 'This is the ultimate master account. It has unconditional administrative rights across the entire tenant.',
    tips: [
      { title: 'Staff Provisioning', text: 'You will use this account to onboard teachers, registrars, and academic heads.' },
      { title: 'Security Standard', text: 'Ensure you use a strong password with a mix of letters, numbers, and symbols.' }
    ]
  },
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
    
    // Validate all steps sequentially before allowing submission
    for (let i = 0; i <= 5; i++) {
      const err = validateStep(i);
      if (err) {
        setError(err);
        setStep(i); // Automatically focus the user on the step with the validation error
        return;
      }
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
  const currentStepInfo = STEPS[step];

  if (completed) {
    return (
      <div className="text-center py-12 px-6 bg-white rounded-3xl border border-border shadow-lg max-w-lg mx-auto">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-success/10 mb-6">
          <div className="h-16 w-16 rounded-full bg-success flex items-center justify-center shadow-md">
            <Check className="h-10 w-10 text-white" />
          </div>
        </div>
        <h1 className="font-display text-3xl font-extrabold text-text-primary mb-3">
          {form.name}
        </h1>
        <p className="text-lg text-text-secondary mb-8">
          Your custom EduCore portal has been successfully provisioned.
        </p>
        <Button
          onClick={() => {
            window.location.href = `http://${form.slug}.${APP_DOMAIN}/auth/login`;
          }}
          size="lg"
          className="w-full flex items-center justify-center gap-2"
        >
          <span>Go to Administrative Dashboard</span>
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Left Dynamic Blue Sidebar - hidden on mobile */}
      <div className="hidden lg:flex lg:w-[38%] bg-primary flex-col justify-between p-12 text-white relative overflow-hidden shrink-0 min-h-screen">
        {/* Subtle decorative background circles */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-white" />
          <div className="absolute bottom-20 right-10 w-56 h-56 rounded-full bg-white" />
        </div>

        {/* Top: Logo branding */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm shadow-sm">
            <span className="text-xl font-black text-white">E</span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight leading-none">EduCore</h1>
            <span className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1 block">SaaS Platform</span>
          </div>
        </div>

        {/* Middle Dynamic step-specific info card */}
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

          {/* Setup Best Practices tip box */}
          <div className="pt-6 border-t border-white/10 space-y-4">
            <span className="text-xs uppercase font-extrabold tracking-wider text-white/70 block">Setup Best Practices</span>
            
            {currentStepInfo.tips.map((tip, index) => (
              <div key={index} className="flex gap-3 bg-white/5 backdrop-blur-xs p-3 rounded-xl border border-white/10 shadow-xs">
                <div className="h-5 w-5 rounded-full bg-white/20 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 shadow-sm">
                  {index + 1}
                </div>
                <div>
                  <span className="text-xs font-bold text-white block">{tip.title}</span>
                  <span className="text-xs text-white/70 leading-relaxed mt-0.5 block">{tip.text}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom dynamic progress indicators and security trust */}
        <div className="relative z-10 pt-6 border-t border-white/10 space-y-4">
          <div className="flex items-center justify-between text-xs text-white/60">
            <span>Step {step + 1} of {STEPS.length} completed</span>
            <span className="font-bold">{Math.round(((step + 1) / STEPS.length) * 100)}% Complete</span>
          </div>
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-white rounded-full transition-all duration-500 ease-out shadow-sm"
              style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-white/70 pt-1">
            <ShieldCheck className="h-4 w-4 text-white/80 shrink-0" />
            <span>FERPA & GDPR compliant data isolation layer</span>
          </div>
        </div>
      </div>

      {/* Right side form view */}
      <div className="flex-1 flex flex-col items-center justify-center bg-background p-6 sm:p-12 lg:p-16 min-h-screen overflow-y-auto w-full">
        {/* Mobile Header Logo - only visible when blue side is hidden */}
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white font-black shadow-sm">
            E
          </div>
          <span className="font-display text-xl font-bold text-text-primary">EduCore</span>
        </div>

        <div className="w-full max-w-xl space-y-6">
          {/* Stepper inside the content view */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-border shadow-xs">
            <div className="flex items-center justify-between overflow-x-auto pb-1 scrollbar-none">
              {STEPS.map((s, i) => (
                <div key={s.label} className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (i < step) setStep(i);
                    }}
                    disabled={i >= step}
                    className="flex items-center text-left focus:outline-none disabled:cursor-not-allowed group"
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                        i < step
                          ? 'bg-primary text-white shadow-sm shadow-primary/20'
                          : i === step
                            ? 'border-2 border-primary text-primary bg-primary/5 shadow-inner'
                            : 'border-2 border-border text-text-muted hover:border-text-muted/50'
                      }`}
                    >
                      {i < step ? <Check className="h-4 w-4" /> : i + 1}
                    </div>
                  </button>
                  {i < STEPS.length - 1 && (
                    <ChevronRight className={`h-4 w-4 mx-2 shrink-0 ${i < step ? 'text-primary' : 'text-border'}`} />
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/60">
              <div>
                <span className="text-[10px] uppercase font-bold text-text-muted">Step {step + 1} of {STEPS.length}</span>
                <span className="font-display text-sm font-bold text-text-primary block">{currentStepInfo.label}</span>
              </div>
              <span className="text-xs text-text-secondary bg-primary-light px-2.5 py-1 rounded-full font-bold">
                {currentStepInfo.sub}
              </span>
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

          {/* Form wrapper */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-border shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Step 0: School Details */}
              {step === 0 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold text-text-primary mb-1">School Profile Details</h3>
                    <p className="text-sm text-text-muted">Introduce your institution to the EduCore environment.</p>
                  </div>

                  <Input
                    label="Official School Name"
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="e.g. Greenfield International School"
                    iconLeft={Building2}
                  />

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-text-primary">Institutional Level</label>
                    <p className="text-xs text-text-muted mb-3">Choose the category that best represents your student body structure.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {SCHOOL_TYPES.map((t) => {
                        const Icon = t.icon;
                        const selected = form.type === t.value;
                        return (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() => updateField('type', t.value)}
                            className={`flex flex-col items-start gap-2.5 rounded-2xl border-2 p-4 text-left transition-all ${
                              selected
                                ? 'border-primary bg-primary/5 text-primary shadow-sm shadow-primary/10'
                                : 'border-border text-text-secondary hover:border-primary/30 hover:bg-background/50'
                            }`}
                          >
                            <div className={`p-2 rounded-xl ${selected ? 'bg-primary/10 text-primary' : 'bg-background text-text-muted'}`}>
                              <Icon className="h-5 w-5" />
                            </div>
                            <div>
                              <span className="text-sm font-bold block">{t.label}</span>
                              <span className="text-xs text-text-muted block mt-1 leading-normal">{t.desc}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Input
                    label="Physical Campus Address"
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="e.g. 123 Learning Lane, Victoria Island, Lagos"
                    iconLeft={MapPin}
                  />

                  <Input
                    label="Official Contact Email Address"
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => updateField('contactEmail', e.target.value)}
                    placeholder="admin@school.com"
                    iconLeft={Mail}
                  />
                </div>
              )}

              {/* Step 1: Subdomain */}
              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold text-text-primary mb-1">Secure Portal URL</h3>
                    <p className="text-sm text-text-muted">Claim your unique web address to access the administrative portal.</p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-text-primary">Subdomain Slug</label>
                    <div className="relative rounded-xl shadow-sm">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Globe className="h-5 w-5 text-text-muted" />
                      </div>
                      <input
                        type="text"
                        value={form.slug}
                        onChange={(e) => handleSlugChange(e.target.value)}
                        className="block w-full rounded-xl border border-border pl-10 pr-12 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                        style={{ height: '44px' }}
                        placeholder="greenfield"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">
                        {slugChecking ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
                        ) : slugAvailable === true && form.slug.length >= 2 ? (
                          <div className="h-6 w-6 rounded-full bg-success/15 flex items-center justify-center">
                            <Check className="h-4 w-4 text-success" />
                          </div>
                        ) : slugAvailable === false ? (
                          <div className="h-6 w-6 rounded-full bg-danger/15 flex items-center justify-center">
                            <XIcon className="h-4 w-4 text-danger" />
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 p-4 rounded-2xl bg-background border border-border">
                      <span className="text-xs uppercase tracking-wider font-extrabold text-text-muted block mb-1">Your Live Portal URL</span>
                      <span className="font-mono text-sm font-bold text-primary break-all">
                        https://{form.slug || 'your-school'}.{APP_DOMAIN}
                      </span>
                    </div>

                    {isReserved && (
                      <div className="mt-3 p-3 rounded-xl bg-warning/5 border border-warning/20 text-xs text-warning flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>This subdomain name is reserved. Please choose another name like your abbreviation.</span>
                      </div>
                    )}
                    <p className="mt-2 text-xs text-text-muted">
                      Only lowercase alphabetic letters, numeric digits, and single hyphens. No special symbols or spaces.
                    </p>
                  </div>
                </div>
              )}

              {/* Step 2: Currency */}
              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold text-text-primary mb-1">Financial Standard Currency</h3>
                    <p className="text-sm text-text-muted">Select the primary currency for your school ledger template.</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {CURRENCIES.map((c) => {
                      const selected = form.currency === c.code;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => updateField('currency', c.code)}
                          className={`flex flex-col items-center justify-center text-center gap-2 rounded-2xl border-2 p-5 transition-all ${
                            selected
                              ? 'border-primary bg-primary/5 text-primary shadow-sm shadow-primary/10'
                              : 'border-border text-text-secondary hover:border-primary/30 hover:bg-background/50'
                          }`}
                        >
                          <span className="text-3xl filter drop-shadow-sm">{c.flag}</span>
                          <span className="text-xl font-extrabold tracking-tight mt-1">{c.symbol}</span>
                          <div className="mt-1">
                            <span className="text-xs font-bold block text-text-primary">{c.name}</span>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-text-muted block mt-0.5">{c.code}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-4 rounded-2xl bg-primary/5 border border-primary/15 text-xs text-text-secondary leading-relaxed flex items-start gap-3">
                    <Coins className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <span>All invoices, class fees structures, payments ledgers, and expense sheets generated within your school instance will adapt to this financial configuration.</span>
                  </div>
                </div>
              )}

              {/* Step 3: Academic Year */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold text-text-primary mb-1">Academic Sessions Setup</h3>
                    <p className="text-sm text-text-muted">Establish the active academic calendar and term subdivisions.</p>
                  </div>

                  <Input
                    label="Active Academic Session Year"
                    value={form.academicYear}
                    onChange={(e) => updateField('academicYear', e.target.value)}
                    placeholder="e.g. 2025/2026"
                    iconLeft={Calendar}
                  />

                  <div className="border-t border-border pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <label className="text-sm font-bold text-text-primary block">Term Intervals</label>
                        <span className="text-xs text-text-muted block mt-0.5">Partition your academic year into term schedules.</span>
                      </div>
                      {form.terms.length < 4 && (
                        <Button type="button" variant="ghost" size="sm" onClick={addTerm} className="text-primary font-bold">
                          + Add New Term
                        </Button>
                      )}
                    </div>

                    <div className="space-y-4">
                      {form.terms.map((term, i) => (
                        <div key={i} className="rounded-2xl border border-border p-4 bg-background/40 relative hover:border-primary/30 transition-all">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs uppercase font-extrabold text-primary tracking-wider">Term Period #{i + 1}</span>
                            {form.terms.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeTerm(i)}
                                className="text-text-muted hover:text-danger p-1 rounded-lg hover:bg-danger/10 transition-colors"
                              >
                                <XIcon className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <span className="text-[10px] uppercase font-bold text-text-muted mb-1 block">Term Name</span>
                              <input
                                type="text"
                                value={term.name}
                                onChange={(e) => updateTerm(i, 'name', e.target.value)}
                                placeholder="e.g. Term 1"
                                className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                                style={{ height: '40px' }}
                              />
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-text-muted mb-1 block">Start Date</span>
                              <input
                                type="date"
                                value={term.startDate}
                                onChange={(e) => updateTerm(i, 'startDate', e.target.value)}
                                className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                                style={{ height: '40px' }}
                              />
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-bold text-text-muted mb-1 block">End Date</span>
                              <input
                                type="date"
                                value={term.endDate}
                                onChange={(e) => updateTerm(i, 'endDate', e.target.value)}
                                className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40"
                                style={{ height: '40px' }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Grading */}
              {step === 4 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold text-text-primary mb-1">Grading & Scoring System</h3>
                    <p className="text-sm text-text-muted">Define the methodology for student outcome assessment.</p>
                  </div>

                  <div>
                    <label className="mb-3 block text-sm font-semibold text-text-primary">Performance Presentation Mode</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(['PERCENTAGE', 'LETTER'] as const).map((mode) => {
                        const selected = form.gradingMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => updateField('gradingMode', mode)}
                            className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 p-5 text-center transition-all ${
                              selected
                                ? 'border-primary bg-primary/5 text-primary shadow-sm shadow-primary/10'
                                : 'border-border text-text-secondary hover:border-primary/30 hover:bg-background/50'
                            }`}
                          >
                            <div className={`h-12 w-12 rounded-xl flex items-center justify-center text-lg font-black ${
                              selected ? 'bg-primary text-white' : 'bg-background text-text-muted border border-border'
                            }`}>
                              {mode === 'PERCENTAGE' ? '%' : 'A+'}
                            </div>
                            <div>
                              <span className="text-sm font-bold block">{mode === 'PERCENTAGE' ? 'Quantitative Percentage' : 'Configurable Letter Grades'}</span>
                              <span className="text-xs text-text-muted leading-normal mt-1.5 block">
                                {mode === 'PERCENTAGE'
                                  ? 'Display scores purely as numeric values (e.g. 89%)'
                                  : 'Map raw percentage marks to customized letter boundaries (e.g. A, B+)'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {form.gradingMode === 'LETTER' && (
                    <div className="border-t border-border pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <label className="text-sm font-bold text-text-primary block">Custom Letter Grade Ranges</label>
                          <span className="text-xs text-text-muted block mt-0.5">Configure score boundaries for automated conversion.</span>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={addBoundary} className="text-primary font-bold">
                          + Add Custom Row
                        </Button>
                      </div>

                      <div className="bg-background/30 rounded-2xl border border-border p-4 space-y-3">
                        <div className="grid grid-cols-12 gap-2 text-[10px] uppercase font-bold text-text-muted px-2">
                          <div className="col-span-3">Grade Label</div>
                          <div className="col-span-4">Min score (%)</div>
                          <div className="col-span-4">Max score (%)</div>
                          <div className="col-span-1"></div>
                        </div>

                        {form.boundaries.map((b, i) => (
                          <div key={i} className="grid grid-cols-12 gap-2 items-center">
                            <div className="col-span-3">
                              <input
                                type="text"
                                value={b.label}
                                onChange={(e) => updateBoundary(i, 'label', e.target.value)}
                                placeholder="e.g. A"
                                className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                                style={{ height: '38px' }}
                              />
                            </div>
                            <div className="col-span-4">
                              <input
                                type="number"
                                value={b.min}
                                onChange={(e) => updateBoundary(i, 'min', e.target.value)}
                                placeholder="Min"
                                className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                                style={{ height: '38px' }}
                              />
                            </div>
                            <div className="col-span-4">
                              <input
                                type="number"
                                value={b.max}
                                onChange={(e) => updateBoundary(i, 'max', e.target.value)}
                                placeholder="Max"
                                className="w-full rounded-xl border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary"
                                style={{ height: '38px' }}
                              />
                            </div>
                            <div className="col-span-1 flex justify-center">
                              <button
                                type="button"
                                onClick={() => removeBoundary(i)}
                                className="text-text-muted hover:text-danger p-1.5 rounded-lg hover:bg-danger/10 transition-colors"
                              >
                                <XIcon className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 5: Admin Account */}
              {step === 5 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold text-text-primary mb-1">Administrative Master Account</h3>
                    <p className="text-sm text-text-muted">Create the ultimate super-user credentials for full platform control.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Administrator First Name"
                      value={form.adminFirstName}
                      onChange={(e) => updateField('adminFirstName', e.target.value)}
                      placeholder="e.g. Jane"
                      iconLeft={User}
                    />
                    <Input
                      label="Administrator Last Name"
                      value={form.adminLastName}
                      onChange={(e) => updateField('adminLastName', e.target.value)}
                      placeholder="e.g. Smith"
                      iconLeft={User}
                    />
                  </div>
                  
                  <Input
                    label="Administrative Login Email"
                    type="email"
                    value={form.adminEmail}
                    onChange={(e) => updateField('adminEmail', e.target.value)}
                    placeholder="admin@school.com"
                    iconLeft={Mail}
                  />
                  
                  <div>
                    <Input
                      label="Secure Master Password"
                      type="password"
                      value={form.adminPassword}
                      onChange={(e) => updateField('adminPassword', e.target.value)}
                      placeholder="At least 8 characters"
                      iconLeft={Lock}
                    />
                    {form.adminPassword && (
                      <div className="mt-3 bg-background p-3 rounded-xl border border-border">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] uppercase font-bold text-text-muted">Password Strength</span>
                          <span className="text-xs font-bold text-text-primary">
                            {getPasswordStrength(form.adminPassword).label}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-border overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${getPasswordStrength(form.adminPassword).color}`}
                            style={{ width: `${getPasswordStrength(form.adminPassword).pct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <Input
                    label="Confirm Secure Password"
                    type="password"
                    value={form.confirmPassword}
                    onChange={(e) => updateField('confirmPassword', e.target.value)}
                    placeholder="Repeat master password"
                    iconLeft={Lock}
                  />

                  <div className="p-4 bg-background rounded-2xl border border-border space-y-4">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.acceptedTos}
                        onChange={(e) => updateField('acceptedTos', e.target.checked)}
                        className="mt-1 h-4 w-4 rounded-lg border-border text-primary focus:ring-primary focus:ring-offset-2 transition-all cursor-pointer"
                      />
                      <span className="text-xs text-text-secondary leading-relaxed">
                        {"I solemnly agree to the school management system's"}{' '}
                        <span className="text-primary font-bold hover:underline cursor-pointer">Terms of SaaS Service</span> and the{' '}
                        <span className="text-primary font-bold hover:underline cursor-pointer">Global Privacy Policy</span>.
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Form Footer Action Buttons */}
              <div className="mt-8 pt-6 border-t border-border flex items-center justify-between">
                <Button 
                  type="button" 
                  variant="secondary" 
                  onClick={handleBack} 
                  disabled={step === 0}
                  className="flex items-center gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </Button>
                
                {step < STEPS.length - 1 ? (
                  <Button 
                    type="button" 
                    onClick={handleNext}
                    className="flex items-center gap-2"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button 
                    type="submit" 
                    loading={submitting}
                    className="flex items-center gap-2 bg-success hover:bg-success-dark text-white border-none shadow-md shadow-success/20"
                  >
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
