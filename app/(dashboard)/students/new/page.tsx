'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { 
  User, 
  GraduationCap, 
  Users, 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  X, 
  Plus, 
  Trash2, 
  Calendar,
  AlertCircle
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';

const objectIdRegex = /^[a-f0-9]{24}$/i;

const guardianSchema = z.object({
  name: z.string().min(1, 'Guardian name is required').max(200),
  relationship: z.string().min(1, 'Relationship is required').max(100),
  phone: z.string().min(1, 'Phone is required').max(50),
  email: z.string().email('Invalid email').max(200),
});

const enrolmentSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  level: z.enum(['PRIMARY', 'SECONDARY']),
  classId: z.string().regex(objectIdRegex, 'Select a class'),
  enrollmentDate: z.string().min(1, 'Enrolment date is required'),
  guardians: z.array(guardianSchema),
});

type FormData = z.infer<typeof enrolmentSchema>;

type FormErrors = Partial<Record<keyof FormData, string>> & { general?: string };

interface ClassOption {
  _id: string;
  name: string;
  level: string;
}

const SECTIONS = [
  { label: 'Personal Details', icon: User },
  { label: 'Academic Scope', icon: GraduationCap },
  { label: 'Guardian Info', icon: Users }
] as const;

export default function EnrolStudentPage() {
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: 'MALE',
    level: 'PRIMARY',
    classId: '' as string,
    enrollmentDate: new Date().toISOString().slice(0, 10),
    guardians: [],
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [classes, setClasses] = useState<ClassOption[]>([]);

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes?limit=200');
        const json = await res.json();
        if (json.success) setClasses(json.data.classes ?? []);
      } catch {
        // non-critical
      }
    }
    loadClasses();
  }, []);

  const filteredClasses = useMemo(
    () => classes.filter((c) => c.level === form.level),
    [classes, form.level]
  );

  function setField<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }

  function addGuardian() {
    setForm((prev) => ({
      ...prev,
      guardians: [
        ...prev.guardians,
        { name: '', relationship: '', phone: '', email: '' },
      ],
    }));
  }

  function removeGuardian(index: number) {
    setForm((prev) => ({
      ...prev,
      guardians: prev.guardians.filter((_, i) => i !== index),
    }));
  }

  function updateGuardian(index: number, field: string, value: string) {
    setForm((prev) => {
      const updated = [...prev.guardians];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, guardians: updated };
    });
  }

  function validateStep(stepIndex: number): boolean {
    const result = enrolmentSchema.safeParse(form);
    if (result.success) {
      setErrors({});
      return true;
    }

    const fieldErrors: FormErrors = {};
    for (const issue of result.error.issues) {
      const path = issue.path[0] as keyof FormData;
      if (!fieldErrors[path]) {
        // Only show errors for fields in the current section
        const inSection =
          (stepIndex === 0 &&
            ['firstName', 'lastName', 'dateOfBirth', 'gender', 'level'].includes(path)) ||
          (stepIndex === 1 && ['classId', 'enrollmentDate'].includes(path)) ||
          (stepIndex === 2 && ['guardians'].includes(path));

        if (inSection || stepIndex === 2) {
          fieldErrors[path] = issue.message;
        }
      }
    }
    setErrors(fieldErrors);
    return Object.keys(fieldErrors).length === 0;
  }

  function nextStep() {
    if (validateStep(step)) {
      setStep((s) => Math.min(s + 1, SECTIONS.length - 1));
    }
  }

  // Go back one step
  function prevStep() {
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handleSubmit() {
    const result = enrolmentSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: FormErrors = {};
      for (const issue of result.error.issues) {
        const path = issue.path[0] as keyof FormData;
        if (!fieldErrors[path]) fieldErrors[path] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const json = await res.json();

      if (!json.success) {
        setErrors({ general: json.error || 'Failed to enrol student' });
        return;
      }

      setSuccess(true);
    } catch {
      setErrors({ general: 'An unexpected error occurred' });
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <Card className="rounded-3xl p-8 border border-success/20 bg-white shadow-lg text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-success/5 rounded-bl-full pointer-events-none" />
          
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success/10 border border-success/20 text-success mb-6">
            <Check className="h-8 w-8" />
          </div>

          <h1 className="font-heading text-3xl font-black text-text-primary tracking-tight mb-2">Student Enrolled Successfully</h1>
          <p className="text-sm text-text-secondary leading-relaxed max-w-sm mx-auto mb-8">
            The profile for <strong className="text-text-primary">{form.firstName} {form.lastName}</strong> has been initialized and added to the academic ledger database.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-6 border-t border-border/60">
            <Button 
              onClick={() => router.push('/students')} 
              className="rounded-xl px-5 font-bold"
            >
              Back to directory
            </Button>
            <Button 
              variant="secondary" 
              onClick={() => {
                setForm({
                  firstName: '',
                  lastName: '',
                  dateOfBirth: '',
                  gender: 'MALE',
                  level: 'PRIMARY',
                  classId: '',
                  enrollmentDate: new Date().toISOString().slice(0, 10),
                  guardians: [],
                });
                setSuccess(false);
                setStep(0);
              }}
              className="rounded-xl px-5 font-bold border-border/80"
            >
              Enrol another student
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <User className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-heading text-3xl font-black text-text-primary tracking-tight">Student Enrollment</h1>
          <p className="text-xs text-text-secondary">Register a new student and assign initial class attributes.</p>
        </div>
      </div>

      {/* Modern Stepper Indicator */}
      <div className="bg-white border border-border/80 rounded-3xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-0">
          {SECTIONS.map((sec, i) => {
            const StepIcon = sec.icon;
            const isCompleted = i < step;
            const isActive = i === step;
            return (
              <div key={sec.label} className="flex items-center flex-1 w-full last:flex-initial">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-2xl text-sm font-bold border transition-all duration-300 ${
                      isCompleted
                        ? 'bg-success border-success text-white shadow-xs'
                        : isActive
                          ? 'bg-primary border-primary text-white shadow-md shadow-primary/20 scale-105'
                          : 'bg-background border-border text-text-muted'
                    }`}
                  >
                    {isCompleted ? <Check className="h-4.5 w-4.5" /> : <span>{i + 1}</span>}
                  </div>
                  <div className="space-y-0.5">
                    <span
                      className={`text-xs uppercase font-extrabold tracking-wider block ${
                        isActive ? 'text-primary' : isCompleted ? 'text-success' : 'text-text-muted'
                      }`}
                    >
                      Step 0{i + 1}
                    </span>
                    <span
                      className={`text-sm font-bold block leading-none ${
                        isActive ? 'text-text-primary' : 'text-text-secondary'
                      }`}
                    >
                      {sec.label}
                    </span>
                  </div>
                </div>
                {i < SECTIONS.length - 1 && (
                  <div className="hidden sm:block flex-1 h-px bg-border mx-6 max-w-[120px]" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {errors.general && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-danger/10 bg-danger/5 px-4 py-3 text-sm font-medium text-danger animate-in fade-in duration-200">
          <AlertCircle className="h-4.5 w-4.5 shrink-0" />
          {errors.general}
        </div>
      )}

      {/* Stepper Card */}
      <div className="bg-white border border-border/80 rounded-3xl p-6 md:p-8 shadow-xs hover:shadow-md transition-all duration-300">
        
        {/* Step 1 — Personal Details */}
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-text-primary mb-1">Personal Details</h2>
              <p className="text-xs text-text-secondary">Core identity details mapped to the student entity profile.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="First Name"
                value={form.firstName}
                onChange={(e) => setField('firstName', e.target.value)}
                error={errors.firstName}
                className="font-medium"
              />
              <Input
                label="Last Name"
                value={form.lastName}
                onChange={(e) => setField('lastName', e.target.value)}
                error={errors.lastName}
                className="font-medium"
              />
              <Input
                label="Date of Birth"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setField('dateOfBirth', e.target.value)}
                error={errors.dateOfBirth}
                className="font-medium"
              />
              
              {/* Gender Radio Blocks */}
              <div className="space-y-2">
                <label className="block text-xs uppercase font-extrabold tracking-wider text-text-secondary">
                  Gender
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['MALE', 'FEMALE', 'OTHER'] as const).map((g) => {
                    const isChecked = form.gender === g;
                    return (
                      <label
                        key={g}
                        className={`flex items-center justify-center h-[40px] px-3 border rounded-xl cursor-pointer text-xs font-bold transition-all duration-200 uppercase tracking-wider select-none ${
                          isChecked
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-border/60 bg-white hover:bg-background text-text-secondary'
                        }`}
                      >
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={isChecked}
                          onChange={(e) =>
                            setField('gender', e.target.value as FormData['gender'])
                          }
                          className="sr-only"
                        />
                        {g.toLowerCase()}
                      </label>
                    );
                  })}
                </div>
                {errors.gender && (
                  <p className="mt-1.5 text-xs font-semibold text-danger">{errors.gender}</p>
                )}
              </div>

              {/* Level Radio Blocks */}
              <div className="space-y-2 md:col-span-2">
                <label className="block text-xs uppercase font-extrabold tracking-wider text-text-secondary">
                  Academic Level Stream
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(['PRIMARY', 'SECONDARY'] as const).map((l) => {
                    const isChecked = form.level === l;
                    return (
                      <label
                        key={l}
                        className={`flex items-center gap-3.5 p-4 border rounded-2xl cursor-pointer transition-all duration-300 ${
                          isChecked
                            ? 'border-primary bg-primary/5 shadow-xs'
                            : 'border-border/60 bg-white hover:bg-background'
                        }`}
                      >
                        <input
                          type="radio"
                          name="level"
                          value={l}
                          checked={isChecked}
                          onChange={(e) => {
                            setField('level', e.target.value as FormData['level']);
                            setField('classId', '' as string);
                          }}
                          className="h-4 w-4 text-primary border-border focus:ring-primary focus:ring-offset-0 focus:ring-opacity-0"
                        />
                        <div className="space-y-0.5">
                          <span className={`text-sm font-bold block ${isChecked ? 'text-primary' : 'text-text-primary'}`}>
                            {l === 'PRIMARY' ? 'Primary Cohort' : 'Secondary Cohort'}
                          </span>
                          <span className="text-[11px] text-text-secondary block">
                            {l === 'PRIMARY' ? 'Grade 1 through 6 cohorts' : 'Year 7 through 12 modules'}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
                {errors.level && (
                  <p className="mt-1.5 text-xs font-semibold text-danger">{errors.level}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 2 — Academic */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-text-primary mb-1">Academic Setup</h2>
              <p className="text-xs text-text-secondary">Assign current student cohort class and matching enrollment date metrics.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Select
                label="Assigned Class"
                value={form.classId}
                onChange={(e) => setField('classId', e.target.value)}
                options={[
                  { value: '', label: 'Select a class...' },
                  ...filteredClasses.map((c) => ({
                    value: c._id,
                    label: c.name,
                  })),
                ]}
                error={errors.classId}
                className="font-medium"
              />
              <Input
                label="Enrolment Date"
                type="date"
                value={form.enrollmentDate}
                onChange={(e) => setField('enrollmentDate', e.target.value)}
                error={errors.enrollmentDate}
                className="font-medium"
              />
            </div>
            {filteredClasses.length === 0 && (
              <div className="rounded-2xl border border-warning/15 bg-warning/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4">
                <p className="text-xs font-semibold text-text-secondary">
                  No classes configured for the <span className="font-bold text-primary">{form.level.toLowerCase()}</span> level.
                </p>
                <button
                  onClick={() => router.push('/classes')}
                  className="text-xs font-extrabold text-primary hover:text-primary-dark uppercase tracking-wider shrink-0"
                >
                  Configure Classes
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 3 — Guardian */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-text-primary mb-1">Guardian Credentials</h2>
                <p className="text-xs text-text-secondary">Emergency contact records and relationship vectors.</p>
              </div>
              {form.guardians.length < 2 && (
                <button
                  type="button"
                  onClick={addGuardian}
                  className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-primary bg-primary/5 hover:bg-primary/10 px-3.5 py-2 border border-primary/10 rounded-xl transition-all duration-200"
                >
                  <Plus className="h-4 w-4" />
                  Add Guardian
                </button>
              )}
            </div>

            {form.guardians.length === 0 ? (
              <div className="rounded-3xl bg-background/50 border border-border/80 p-8 text-center space-y-4">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Users className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-text-primary">No emergency contacts linked</p>
                  <p className="text-xs text-text-secondary max-w-xs mx-auto">Add at least one guardian account to verify emergency communications.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={addGuardian} className="rounded-xl font-bold border-border/80">
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Guardian Profile
                </Button>
              </div>
            ) : (
              <div className="space-y-4.5">
                {form.guardians.map((g, i) => (
                  <div
                    key={i}
                    className="rounded-3xl border border-border bg-background/30 p-5 space-y-4 relative hover:border-primary/20 transition-all duration-200"
                  >
                    <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
                      <span className="text-xs font-black uppercase text-primary tracking-wider font-mono">
                        Guardian contact 0{i + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeGuardian(i)}
                        className="text-xs font-bold text-text-muted hover:text-danger flex items-center gap-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input
                        label="Full Name"
                        value={g.name}
                        onChange={(e) => updateGuardian(i, 'name', e.target.value)}
                        className="font-medium"
                      />
                      <Input
                        label="Relationship"
                        value={g.relationship}
                        onChange={(e) =>
                          updateGuardian(i, 'relationship', e.target.value)
                        }
                        placeholder="e.g. Father, Mother"
                        className="font-medium"
                      />
                      <Input
                        label="Phone Number"
                        value={g.phone}
                        onChange={(e) =>
                          updateGuardian(i, 'phone', e.target.value)
                        }
                        className="font-medium"
                      />
                      <Input
                        label="Email Address"
                        type="email"
                        value={g.email}
                        onChange={(e) =>
                          updateGuardian(i, 'email', e.target.value)
                        }
                        className="font-medium"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Form Navigation Controls */}
      <div className="flex items-center justify-between pt-4">
        <div>
          {step > 0 && (
            <Button 
              variant="secondary" 
              onClick={prevStep}
              className="rounded-xl font-bold border-border/80"
            >
              Previous Step
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          <Button 
            variant="secondary" 
            onClick={() => router.push('/students')}
            className="rounded-xl font-bold border-border/80"
          >
            Cancel
          </Button>
          {step < SECTIONS.length - 1 ? (
            <Button onClick={nextStep} className="rounded-xl font-bold">
              Continue
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} loading={loading} className="rounded-xl font-bold shadow-md shadow-primary/10">
              {loading ? 'Finalizing Enrollment...' : 'Submit Profile'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
