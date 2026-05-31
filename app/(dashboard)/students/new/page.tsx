'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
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

const SECTIONS = ['Personal Details', 'Academic', 'Guardian'] as const;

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
      <div>
        <h1
          className="text-2xl font-semibold text-text-primary mb-6"
          style={{ fontFamily: 'var(--font-dm-serif-display)' }}
        >
          Student Enrolled
        </h1>
        <Card className="max-w-lg">
          <div className="rounded-md bg-success-light p-4 mb-4">
            <p className="text-sm text-success">
              Student has been enrolled successfully.
            </p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => router.push('/students')}>
              Back to Students
            </Button>
            <Button variant="secondary" onClick={() => router.push('/students/new')}>
              Enrol Another
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <h1
        className="text-2xl font-semibold text-text-primary mb-8"
        style={{ fontFamily: 'var(--font-dm-serif-display)' }}
      >
        Enrol Student
      </h1>

      {/* Progress indicator */}
      <div className="mb-8 flex items-center gap-2">
        {SECTIONS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                i <= step
                  ? 'bg-primary text-white'
                  : 'bg-background text-text-muted border border-border'
              }`}
            >
              {i + 1}
            </div>
            <span
              className={`text-sm ${
                i === step ? 'font-medium text-text-primary' : 'text-text-muted'
              }`}
            >
              {label}
            </span>
            {i < SECTIONS.length - 1 && (
              <div
                className={`h-px w-8 ${
                  i < step ? 'bg-primary' : 'bg-border'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {errors.general && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">
          {errors.general}
        </div>
      )}

      {/* Section 1 — Personal Details */}
      {step === 0 && (
        <Card>
          <h2 className="text-lg font-semibold text-text-primary mb-6">
            Personal Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Input
              label="First Name"
              value={form.firstName}
              onChange={(e) => setField('firstName', e.target.value)}
              error={errors.firstName}
            />
            <Input
              label="Last Name"
              value={form.lastName}
              onChange={(e) => setField('lastName', e.target.value)}
              error={errors.lastName}
            />
            <Input
              label="Date of Birth"
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setField('dateOfBirth', e.target.value)}
              error={errors.dateOfBirth}
            />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                Gender
              </label>
              <div className="flex gap-4 pt-1">
                {(['MALE', 'FEMALE', 'OTHER'] as const).map((g) => (
                  <label
                    key={g}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="gender"
                      value={g}
                      checked={form.gender === g}
                      onChange={(e) =>
                        setField('gender', e.target.value as FormData['gender'])
                      }
                      className="h-4 w-4 text-primary border-border focus:ring-primary"
                    />
                    <span className="text-sm text-text-primary capitalize">
                      {g.toLowerCase()}
                    </span>
                  </label>
                ))}
              </div>
              {errors.gender && (
                <p className="mt-1 text-xs text-danger">{errors.gender}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                Level
              </label>
              <div className="flex gap-4 pt-1">
                {(['PRIMARY', 'SECONDARY'] as const).map((l) => (
                  <label
                    key={l}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="level"
                      value={l}
                      checked={form.level === l}
                      onChange={(e) => {
                        setField('level', e.target.value as FormData['level']);
                        setField('classId', '' as string);
                      }}
                      className="h-4 w-4 text-primary border-border focus:ring-primary"
                    />
                    <span className="text-sm text-text-primary capitalize">
                      {l === 'PRIMARY' ? 'Primary' : 'Secondary'}
                    </span>
                  </label>
                ))}
              </div>
              {errors.level && (
                <p className="mt-1 text-xs text-danger">{errors.level}</p>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Section 2 — Academic */}
      {step === 1 && (
        <Card>
          <h2 className="text-lg font-semibold text-text-primary mb-6">
            Academic
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Select
              label="Class"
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
            />
            <Input
              label="Enrolment Date"
              type="date"
              value={form.enrollmentDate}
              onChange={(e) => setField('enrollmentDate', e.target.value)}
              error={errors.enrollmentDate}
            />
          </div>
          {filteredClasses.length === 0 && (
            <p className="mt-3 text-sm text-text-muted">
              No classes available for the selected level.{' '}
              <button
                onClick={() => router.push('/classes/create')}
                className="text-primary hover:text-primary-dark"
              >
                Create one
              </button>
            </p>
          )}
        </Card>
      )}

      {/* Section 3 — Guardian */}
      {step === 2 && (
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-text-primary">
              Guardian
            </h2>
            {form.guardians.length < 2 && (
              <button
                type="button"
                onClick={addGuardian}
                className="text-sm font-medium text-primary hover:text-primary-dark transition-colors"
              >
                + Add Guardian
              </button>
            )}
          </div>

          {form.guardians.length === 0 ? (
            <div className="rounded-md bg-background border border-border p-6 text-center">
              <p className="text-sm text-text-muted mb-3">
                No guardians added yet.
              </p>
              <Button variant="secondary" size="sm" onClick={addGuardian}>
                Add Guardian
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {form.guardians.map((g, i) => (
                <div
                  key={i}
                  className="rounded-md border border-border p-4"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-text-primary">
                      Guardian {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeGuardian(i)}
                      className="text-xs text-danger hover:text-danger transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Input
                      label="Name"
                      value={g.name}
                      onChange={(e) => updateGuardian(i, 'name', e.target.value)}
                    />
                    <Input
                      label="Relationship"
                      value={g.relationship}
                      onChange={(e) =>
                        updateGuardian(i, 'relationship', e.target.value)
                      }
                      placeholder="e.g. Father, Mother"
                    />
                    <Input
                      label="Phone"
                      value={g.phone}
                      onChange={(e) =>
                        updateGuardian(i, 'phone', e.target.value)
                      }
                    />
                    <Input
                      label="Email"
                      type="email"
                      value={g.email}
                      onChange={(e) =>
                        updateGuardian(i, 'email', e.target.value)
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Navigation */}
      <div className="mt-8 flex items-center justify-between">
        <div>
          {step > 0 && (
            <Button variant="secondary" onClick={prevStep}>
              Previous
            </Button>
          )}
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => router.push('/students')}>
            Cancel
          </Button>
          {step < SECTIONS.length - 1 ? (
            <Button onClick={nextStep}>Continue</Button>
          ) : (
            <Button onClick={handleSubmit} loading={loading}>
              {loading ? 'Enrolling...' : 'Enrol Student'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
