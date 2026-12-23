'use client';

import { useState, useEffect, FormEvent, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, ArrowLeft, Check, Layers, Calendar, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { useSchoolConfig } from '@/hooks/useSchoolConfig';
import { getAcademicYearOptions } from '@/utils/academicYear';

export default function CreateClassPage() {
  const router = useRouter();
  const { academicYear: currentYear, loading: configLoading } = useSchoolConfig();

  const [name, setName] = useState('');
  const [level, setLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [academicYear, setAcademicYear] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [errorHint, setErrorHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const yearOptions = useMemo(
    () => getAcademicYearOptions(currentYear, academicYear ? [academicYear] : []),
    [currentYear, academicYear]
  );

  // Pre-select the school's current academic year once it loads.
  useEffect(() => {
    if (!academicYear && currentYear) setAcademicYear(currentYear);
  }, [currentYear, academicYear]);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Class name is required. For example: Year 7A or Primary 3.';
    else if (name.trim().length > 100) next.name = 'Class name must be 100 characters or fewer.';
    if (!academicYear.trim()) next.academicYear = 'Select an academic year from the list.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setErrorHint('');
    if (!validate()) return;

    setLoading(true);

    try {
      const res = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), level, academicYear }),
      });

      const json = await res.json().catch(() => null);

      if (!json) {
        setError(`The server returned an unreadable response (HTTP ${res.status}). The class was not created.`);
        setErrorHint('Check your connection, then try again.');
        return;
      }

      if (!res.ok || !json.success) {
        setError(json.error || `Could not create the class (HTTP ${res.status}).`);
        if (res.status === 401) setErrorHint('Your session expired. Sign in again and resubmit.');
        else if (res.status === 403) setErrorHint('Only school admins can create classes.');
        else if (res.status === 429) setErrorHint('Too many requests. Wait one minute, then try again.');
        else setErrorHint('Check the class name and academic year, then try again.');
        return;
      }

      setSuccess(true);
    } catch (err) {
      setError(
        `Could not reach the server. The class was not created. ${err instanceof Error && err.message ? `Details: ${err.message}` : ''}`.trim()
      );
      setErrorHint('Check your internet connection, then try again.');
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
          <h1 className="font-display text-3xl font-semibold text-text-primary">Class created</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-text-secondary">
            <strong className="text-text-primary">{name}</strong> is ready for the {academicYear} academic year.
            You can now add students to this class.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 border-t border-border pt-6 sm:flex-row">
            <Button onClick={() => router.push('/classes')}>Back to classes</Button>
            <Button
              variant="secondary"
              onClick={() => {
                setName('');
                setLevel('PRIMARY');
                setAcademicYear(currentYear || '');
                setFieldErrors({});
                setError('');
                setSuccess(false);
              }}
            >
              Create another class
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="border-b border-border pb-5">
        <Link
          href="/classes"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Classes
        </Link>
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <PlusCircle className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-semibold leading-tight text-text-primary">
              Create Class
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Add a new class for an academic year. Class names must be unique within the same academic year.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <ErrorAlert
          title="Class was not created"
          message={error}
          hint={errorHint}
          onDismiss={() => {
            setError('');
            setErrorHint('');
          }}
        />
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6 rounded-2xl border border-border bg-surface p-6 shadow-xs md:p-8"
      >
        <Input
          label="Class Name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setFieldErrors((prev) => ({ ...prev, name: '' }));
          }}
          placeholder="e.g. Year 7A, Primary 3"
          error={fieldErrors.name}
          helperText="Use the name your school uses on timetables and report cards."
          className="font-medium"
        />

        <div className="space-y-2">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
            <Layers className="h-3.5 w-3.5 text-primary" /> Academic level
          </span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Academic level">
            {(['PRIMARY', 'SECONDARY'] as const).map((l) => {
              const isChecked = level === l;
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
                    onChange={() => setLevel(l)}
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
        </div>

        <div className="space-y-1.5">
          <Select
            label="Academic Year"
            value={academicYear}
            onChange={(e) => {
              setAcademicYear(e.target.value);
              setFieldErrors((prev) => ({ ...prev, academicYear: '' }));
            }}
            options={[
              { value: '', label: configLoading ? 'Loading academic years...' : 'Select an academic year...' },
              ...yearOptions.map((year) => ({
                value: year,
                label: year === currentYear ? `${year} (current year)` : year,
              })),
            ]}
            error={fieldErrors.academicYear}
            className="font-medium"
          />
          <p className="flex items-center gap-1.5 text-xs text-text-muted">
            <Calendar className="h-3.5 w-3.5" />
            {currentYear
              ? `Your school calendar is set to ${currentYear}. Other years are shown so you can plan ahead.`
              : 'The list uses the school calendar. You can change the current year in Settings.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-border pt-5">
          <Button type="submit" loading={loading} disabled={loading} iconLeft={BookOpen}>
            {loading ? 'Creating class...' : 'Create class'}
          </Button>
          <Button variant="secondary" type="button" onClick={() => router.push('/classes')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
