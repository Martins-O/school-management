'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { PlusCircle, ArrowLeft, Check, AlertCircle } from 'lucide-react';

export default function CreateClassPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [level, setLevel] = useState<'PRIMARY' | 'SECONDARY'>('PRIMARY');
  const [academicYear, setAcademicYear] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, level, academicYear }),
      });

      const json = await res.json();

      if (!json.success) {
        setError(json.error || 'Failed to create class');
        return;
      }

      setSuccess(true);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="max-w-xl mx-auto py-12 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
        <Card className="rounded-3xl p-8 border border-success/20 bg-surface shadow-lg text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-success/5 rounded-bl-full pointer-events-none" />
          
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success/10 border border-success/20 text-success mb-6">
            <Check className="h-8 w-8" />
          </div>

          <h1 className="font-heading text-3xl font-black text-text-primary tracking-tight mb-2">Class Cohort Created</h1>
          <p className="text-sm text-text-secondary leading-relaxed max-w-sm mx-auto mb-8">
            The class <strong className="text-text-primary">{name}</strong> has been initialized successfully under the active academic calendar ledger.
          </p>

          <div className="flex gap-3 justify-center pt-6 border-t border-border/60">
            <Button onClick={() => router.push('/classes')} className="rounded-xl px-5 font-bold shadow-md shadow-primary/10">
              Back to Classes
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-xl space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Back to classes */}
      <button
        onClick={() => router.push('/classes')}
        className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-text-secondary hover:text-primary transition-colors duration-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Classes
      </button>

      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <PlusCircle className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-heading text-3xl font-black text-text-primary tracking-tight">Create Class</h1>
          <p className="text-xs text-text-secondary">Register a new class cohort and configure its academic stream level.</p>
        </div>
      </div>

      <Card className="rounded-3xl p-6 md:p-8 hover:shadow-md transition-shadow duration-300">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-danger/10 bg-danger/5 px-4 py-3 text-sm font-medium text-danger animate-in fade-in duration-200">
              <AlertCircle className="h-4.5 w-4.5 shrink-0" />
              {error}
            </div>
          )}

          <Input
            label="Class Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Year 7A, Primary 3"
            className="font-medium"
          />

          {/* Level Radio Cards */}
          <div className="space-y-2">
            <label className="block text-xs uppercase font-extrabold tracking-wider text-text-secondary">
              Academic Stream Level
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['PRIMARY', 'SECONDARY'] as const).map((l) => {
                const isChecked = level === l;
                return (
                  <label
                    key={l}
                    className={`flex items-center gap-3.5 p-4 border rounded-2xl cursor-pointer transition-all duration-300 select-none ${
                      isChecked
                        ? 'border-primary bg-primary/5 shadow-xs'
                        : 'border-border/60 bg-surface hover:bg-background'
                    }`}
                  >
                    <input
                      type="radio"
                      name="level"
                      value={l}
                      checked={isChecked}
                      onChange={(e) => setLevel(e.target.value as 'PRIMARY' | 'SECONDARY')}
                      className="h-4 w-4 text-primary border-border focus:ring-primary focus:ring-offset-0 focus:ring-opacity-0"
                    />
                    <div className="space-y-0.5">
                      <span className={`text-sm font-bold block ${isChecked ? 'text-primary' : 'text-text-primary'}`}>
                        {l === 'PRIMARY' ? 'Primary Stream' : 'Secondary Stream'}
                      </span>
                      <span className="text-[11px] text-text-secondary block">
                        {l === 'PRIMARY' ? 'Grades 1 - 6' : 'Years 7 - 12'}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <Input
            label="Academic Year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="e.g. 2025/2026"
            className="font-medium"
          />

          <div className="flex gap-3 pt-4 border-t border-border/60">
            <Button type="submit" loading={loading} disabled={loading} className="rounded-xl px-5 font-bold shadow-md shadow-primary/10">
              {loading ? 'Creating...' : 'Create Class'}
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() => router.push('/classes')}
              className="rounded-xl px-5 font-bold border-border/80"
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
