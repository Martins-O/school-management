'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import {
  UserPlus,
  GraduationCap,
  Users,
  ArrowRight,
  ArrowLeft,
  Check,
  Plus,
  Trash2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ErrorAlert } from '@/components/ui/ErrorAlert';

const objectIdRegex = /^[a-f0-9]{24}$/i;

// Guardian email is optional. Empty text is accepted; any other value must be
// a valid email address.
const guardianEmail = z
  .string()
  .trim()
  .max(200, 'Guardian email must be 200 characters or fewer')
  .refine(
    (value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    'Enter a valid guardian email address, or leave the field empty'
  );

const guardianSchema = z.object({
  name: z.string().trim().min(1, 'Guardian name is required').max(200, 'Guardian name is too long'),
  relationship: z.string().trim().min(1, 'Relationship is required').max(100, 'Relationship is too long'),
  phone: z.string().trim().min(1, 'Phone number is required').max(50, 'Phone number is too long'),
  email: guardianEmail,
});

const enrolmentSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100, 'First name is too long'),
  lastName: z.string().trim().min(1, 'Last name is required').max(100, 'Last name is too long'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER'], { message: 'Select a gender' }),
  level: z.enum(['PRIMARY', 'SECONDARY'], { message: 'Select a level' }),
  classId: z.string().regex(objectIdRegex, 'Select a class'),
  enrollmentDate: z.string().min(1, 'Enrolment date is required'),
  guardians: z.array(guardianSchema).max(2, 'Add no more than 2 guardians'),
});

type FormData = z.infer<typeof enrolmentSchema>;

interface ClassOption {
  _id: string;
  name: string;
  level: string;
}

const SECTIONS = [
  { label: 'Personal Details', icon: UserPlus, fields: ['firstName', 'lastName', 'dateOfBirth', 'gender', 'level'] },
  { label: 'Academic Placement', icon: GraduationCap, fields: ['classId', 'enrollmentDate'] },
  { label: 'Guardians', icon: Users, fields: ['guardians'] },
] as const;

const emptyGuardian = () => ({ name: '', relationship: '', phone: '', email: '' });

const emptyForm = (): FormData => ({
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  gender: 'MALE',
  level: 'PRIMARY',
  classId: '',
  enrollmentDate: new Date().toISOString().slice(0, 10),
  guardians: [],
});

export default function EnrolStudentPage() {
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormData>(emptyForm);
  // Errors keyed by field path: "firstName", "classId", "guardians.0.email".
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stepMessages, setStepMessages] = useState<string[]>([]);
  const [generalError, setGeneralError] = useState('');
  const [generalHint, setGeneralHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [classesError, setClassesError] = useState('');

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes?limit=200');
        const json = await res.json().catch(() => null);
        if (json?.success) {
          setClasses(json.data.classes ?? []);
        } else {
          setClassesError(
            json?.error ||
              `Could not load classes (HTTP ${res.status}). You can still fill the form, but you need a class to finish.`
          );
        }
      } catch (err) {
        setClassesError(
          `Could not load classes. ${err instanceof Error ? err.message : 'Check your connection and reload the page.'}`
        );
      }
    }
    loadClasses();
  }, []);

  const filteredClasses = useMemo(
    () => classes.filter((c) => c.level === form.level),
    [classes, form.level]
  );

  function clearError(key: string) {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }

  function setField<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const copy = { ...prev };
      for (const k of Object.keys(copy)) {
        if (k === key || k.startsWith(`${key}.`)) delete copy[k];
      }
      return copy;
    });
  }

  function addGuardian() {
    if (form.guardians.length >= 2) return;
    setForm((prev) => ({ ...prev, guardians: [...prev.guardians, emptyGuardian()] }));
  }

  function removeGuardian(index: number) {
    setForm((prev) => ({ ...prev, guardians: prev.guardians.filter((_, i) => i !== index) }));
    setErrors((prev) => {
      const copy = { ...prev };
      for (const k of Object.keys(copy)) {
        if (k.startsWith('guardians.')) delete copy[k];
      }
      return copy;
    });
  }

  function updateGuardian(index: number, field: keyof ReturnType<typeof emptyGuardian>, value: string) {
    setForm((prev) => {
      const updated = [...prev.guardians];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, guardians: updated };
    });
    clearError(`guardians.${index}.${field}`);
  }

  function collectStepErrors(stepIndex: number, data: FormData) {
    const result = enrolmentSchema.safeParse(data);
    if (result.success) return { fieldErrors: {}, messages: [] };

    const section = SECTIONS[stepIndex];
    const fieldErrors: Record<string, string> = {};
    const messages: string[] = [];

    for (const issue of result.error.issues) {
      const path = issue.path.map((p) => String(p));
      const root = path[0];
      const key = path.join('.');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;

      // Only show messages that belong to the current step.
      const inSection = (section.fields as readonly string[]).includes(root);
      if (!inSection) continue;

      if (root === 'guardians' && path.length >= 3) {
        const gi = Number(path[1]) + 1;
        messages.push(`Guardian ${gi} - ${path[2] === 'name' ? 'Full name' : path[2] === 'phone' ? 'Phone' : path[2] === 'email' ? 'Email' : 'Relationship'}: ${issue.message}`);
      } else {
        messages.push(issue.message);
      }
    }

    return { fieldErrors, messages };
  }

  function nextStep() {
    const { fieldErrors, messages } = collectStepErrors(step, form);
    setErrors((prev) => ({ ...prev, ...fieldErrors }));
    setStepMessages(messages);
    setGeneralError('');
    if (messages.length === 0) {
      setStep((s) => Math.min(s + 1, SECTIONS.length - 1));
    }
  }

  function prevStep() {
    setStepMessages([]);
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handleSubmit() {
    const result = enrolmentSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      const messages: string[] = [];
      for (const issue of result.error.issues) {
        const key = issue.path.map((p) => String(p)).join('.');
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
        messages.push(issue.message);
      }
      setErrors(fieldErrors);
      setStepMessages([]);
      setGeneralError(`The student was not enrolled because ${messages.length} field${messages.length === 1 ? '' : 's'} need attention: ${messages.join('; ')}.`);
      setGeneralHint('Go back through the steps and fix the highlighted fields.');
      return;
    }

    setLoading(true);
    setErrors({});
    setStepMessages([]);
    setGeneralError('');
    setGeneralHint('');

    try {
      const res = await fetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.data),
      });

      const json = await res.json().catch(() => null);

      if (!json) {
        setGeneralError(
          `The server returned an unreadable response (HTTP ${res.status}). The student was not enrolled.`
        );
        setGeneralHint('Check your connection, sign in again if needed, then submit the form again.');
        return;
      }

      if (!res.ok || !json.success) {
        setGeneralError(json.error || `Enrolment failed with HTTP ${res.status}.`);
        if (res.status === 401) setGeneralHint('Your session expired. Sign in again and resubmit.');
        else if (res.status === 403) setGeneralHint('Only school admins can enrol students.');
        else if (res.status === 429) setGeneralHint('Too many requests. Wait one minute, then try again.');
        else setGeneralHint('Check the details in each step, then submit again.');
        return;
      }

      setSuccess(true);
    } catch (err) {
      setGeneralError(
        `Could not reach the server. The student was not enrolled. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim()
      );
      setGeneralHint('Check your internet connection, then submit the form again.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="mx-auto max-w-xl py-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="rounded-3xl border border-success/25 bg-surface p-8 text-center shadow-sm">
          <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-success/25 bg-success/10 text-success">
            <Check className="h-8 w-8" />
          </span>
          <h1 className="font-display text-3xl font-semibold text-text-primary">
            Student enrolled
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-text-secondary">
            <strong className="text-text-primary">
              {form.firstName} {form.lastName}
            </strong>{' '}
            is now on the student list for {form.level === 'PRIMARY' ? 'Primary' : 'Secondary'}.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 border-t border-border pt-6 sm:flex-row">
            <Button onClick={() => router.push('/students')}>Go to students</Button>
            <Button
              variant="secondary"
              onClick={() => {
                setForm(emptyForm());
                setErrors({});
                setStepMessages([]);
                setGeneralError('');
                setGeneralHint('');
                setSuccess(false);
                setStep(0);
              }}
            >
              Enrol another student
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Header */}
      <div className="border-b border-border pb-5">
        <Link
          href="/students"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Students
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UserPlus className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-3xl font-semibold leading-tight text-text-primary">
                Enrol New Student
              </h1>
              <p className="mt-1 text-sm text-text-secondary">
                Add the student details, choose a class, then add guardian contacts. Only the first two steps are
                required. Guardians are optional.
              </p>
            </div>
          </div>
          <Link
            href="/students/import"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 text-sm font-semibold text-text-primary transition-colors hover:border-primary/40 hover:bg-primary-light/40"
          >
            <Upload className="h-4 w-4" />
            Import many students
          </Link>
        </div>
      </div>

      {classesError && (
        <ErrorAlert
          title="Classes could not load"
          message={classesError}
          hint="Open the Classes page to create a class first, then come back to this form."
        />
      )}

      {generalError && (
        <ErrorAlert
          title="Student was not enrolled"
          message={generalError}
          hint={generalHint}
          onDismiss={() => {
            setGeneralError('');
            setGeneralHint('');
          }}
        />
      )}

      {/* Stepper */}
      <ol className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs sm:flex-row sm:items-center sm:gap-2">
        {SECTIONS.map((sec, i) => {
          const isCompleted = i < step;
          const isActive = i === step;
          const Icon = sec.icon;
          return (
            <li key={sec.label} className="flex flex-1 items-center gap-2">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-bold ${
                  isCompleted
                    ? 'border-success/30 bg-success/10 text-success'
                    : isActive
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-border bg-background text-text-muted'
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </div>
              <div className="min-w-0">
                <p
                  className={`text-[11px] font-semibold uppercase tracking-wider ${
                    isActive ? 'text-primary' : isCompleted ? 'text-success' : 'text-text-muted'
                  }`}
                >
                  Step {i + 1} of {SECTIONS.length}
                </p>
                <p className={`truncate text-sm font-bold ${isActive ? 'text-text-primary' : 'text-text-secondary'}`}>
                  {sec.label}
                  {i === 2 && <span className="font-normal text-text-muted"> (optional)</span>}
                </p>
              </div>
              {i < SECTIONS.length - 1 && (
                <span className="mx-2 hidden h-px flex-1 bg-border sm:block" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>

      {stepMessages.length > 0 && (
        <ErrorAlert
          title="Please fix these fields before you continue"
          message={stepMessages.join('; ')}
          hint="Correct the highlighted fields below. Your entries are kept."
        />
      )}

      {/* Form card */}
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs md:p-8">
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-text-primary">Personal details</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                Basic identity details for the student record.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Input
                label="First Name"
                value={form.firstName}
                onChange={(e) => setField('firstName', e.target.value)}
                error={errors.firstName}
                placeholder="e.g. Ada"
                className="font-medium"
              />
              <Input
                label="Last Name"
                value={form.lastName}
                onChange={(e) => setField('lastName', e.target.value)}
                error={errors.lastName}
                placeholder="e.g. Okafor"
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

              <div className="space-y-1.5">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  Gender
                </span>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Gender">
                  {(['MALE', 'FEMALE', 'OTHER'] as const).map((g) => {
                    const isChecked = form.gender === g;
                    return (
                      <label
                        key={g}
                        className={`flex h-11 cursor-pointer select-none items-center justify-center rounded-xl border text-xs font-bold uppercase tracking-wider transition-colors ${
                          isChecked
                            ? 'border-primary bg-primary-light/60 text-primary'
                            : 'border-border-strong/80 bg-surface text-text-secondary hover:bg-background'
                        }`}
                      >
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={isChecked}
                          onChange={() => setField('gender', g)}
                          className="sr-only"
                        />
                        {g.toLowerCase()}
                      </label>
                    );
                  })}
                </div>
                {errors.gender && <p className="text-xs font-medium text-danger">{errors.gender}</p>}
              </div>

              <div className="space-y-2 md:col-span-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  Academic level
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Academic level">
                  {(['PRIMARY', 'SECONDARY'] as const).map((l) => {
                    const isChecked = form.level === l;
                    return (
                      <label
                        key={l}
                        className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
                          isChecked
                            ? 'border-primary bg-primary-light/50'
                            : 'border-border-strong/80 bg-surface hover:bg-background'
                        }`}
                      >
                        <input
                          type="radio"
                          name="level"
                          value={l}
                          checked={isChecked}
                          onChange={() => {
                            setField('level', l);
                            setForm((prev) => ({ ...prev, level: l, classId: '' }));
                            clearError('classId');
                          }}
                          className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]"
                        />
                        <span>
                          <span className={`block text-sm font-bold ${isChecked ? 'text-primary' : 'text-text-primary'}`}>
                            {l === 'PRIMARY' ? 'Primary' : 'Secondary'}
                          </span>
                          <span className="mt-0.5 block text-xs text-text-secondary">
                            {l === 'PRIMARY' ? 'Primary school classes' : 'Secondary school classes'}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {errors.level && <p className="text-xs font-medium text-danger">{errors.level}</p>}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-text-primary">Academic placement</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                Choose the student&apos;s class. The class must match the selected level (
                {form.level === 'PRIMARY' ? 'Primary' : 'Secondary'}).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Select
                label="Assigned Class"
                value={form.classId}
                onChange={(e) => setField('classId', e.target.value)}
                options={[
                  { value: '', label: 'Select a class...' },
                  ...filteredClasses.map((c) => ({ value: c._id, label: c.name })),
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

            {filteredClasses.length === 0 && !classesError && (
              <div className="flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold text-text-secondary">
                  No classes found for the{' '}
                  <span className="font-bold text-primary">{form.level.toLowerCase()}</span> level. Create a class
                  first, then come back to this form.
                </p>
                <Link
                  href="/classes/create"
                  className="shrink-0 text-xs font-bold uppercase tracking-wider text-primary hover:underline"
                >
                  Create a class
                </Link>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-lg font-bold text-text-primary">Guardian contacts (optional)</h2>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Add up to two guardians. Email is optional. You can skip this step and add guardians later.
                </p>
              </div>
              {form.guardians.length < 2 && (
                <Button variant="secondary" size="sm" onClick={addGuardian} iconLeft={Plus}>
                  Add guardian
                </Button>
              )}
            </div>

            {errors.guardians && <p className="text-xs font-medium text-danger">{errors.guardians}</p>}

            {form.guardians.length === 0 ? (
              <div className="rounded-2xl border border-border bg-background/60 p-8 text-center">
                <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Users className="h-5 w-5" />
                </span>
                <p className="text-sm font-bold text-text-primary">No guardians added</p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-text-secondary">
                  Guardians are optional. Add one now if you want emergency contact details on file, or skip this
                  step.
                </p>
                <Button variant="secondary" size="sm" onClick={addGuardian} className="mt-4" iconLeft={Plus}>
                  Add guardian
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {form.guardians.map((g, i) => (
                  <div key={i} className="rounded-2xl border border-border bg-background/40 p-5">
                    <div className="mb-4 flex items-center justify-between border-b border-border/60 pb-2.5">
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-primary">
                        Guardian {i + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeGuardian(i)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted transition-colors hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <Input
                        label="Full Name"
                        value={g.name}
                        onChange={(e) => updateGuardian(i, 'name', e.target.value)}
                        error={errors[`guardians.${i}.name`]}
                        placeholder="e.g. Chidi Okafor"
                        className="font-medium"
                      />
                      <Input
                        label="Relationship"
                        value={g.relationship}
                        onChange={(e) => updateGuardian(i, 'relationship', e.target.value)}
                        error={errors[`guardians.${i}.relationship`]}
                        placeholder="e.g. Father, Mother"
                        className="font-medium"
                      />
                      <Input
                        label="Phone Number"
                        value={g.phone}
                        onChange={(e) => updateGuardian(i, 'phone', e.target.value)}
                        error={errors[`guardians.${i}.phone`]}
                        placeholder="e.g. +2348012345678"
                        className="font-medium"
                      />
                      <Input
                        label="Email Address (optional)"
                        type="email"
                        value={g.email}
                        onChange={(e) => updateGuardian(i, 'email', e.target.value)}
                        error={errors[`guardians.${i}.email`]}
                        placeholder="Optional"
                        helperText="Leave empty if the guardian has no email."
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

      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {step > 0 && (
            <Button variant="secondary" onClick={prevStep} iconLeft={ArrowLeft}>
              Previous step
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => router.push('/students')}>
            Cancel
          </Button>
          {step < SECTIONS.length - 1 ? (
            <Button onClick={nextStep} iconRight={ArrowRight}>
              Continue
            </Button>
          ) : (
            <Button onClick={handleSubmit} loading={loading}>
              {loading ? 'Enrolling student...' : 'Enrol student'}
            </Button>
          )}
        </div>
      </div>

      {step === 2 && form.guardians.length === 0 && (
        <p className="flex items-center gap-2 text-xs text-text-secondary">
          <AlertCircle className="h-3.5 w-3.5 text-text-muted" />
          No guardian will be saved. Click &quot;Enrol student&quot; to finish, or add a guardian above.
        </p>
      )}
    </div>
  );
}
