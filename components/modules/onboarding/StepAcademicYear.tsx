'use client';

import { Calendar, Plus, X } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { FormData } from './types';

interface Props {
  form: Pick<FormData, 'academicYear' | 'terms'>;
  updateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void;
  addTerm: () => void;
  updateTerm: (index: number, field: string, value: string) => void;
  removeTerm: (index: number) => void;
}

export function StepAcademicYear({ form, updateField, addTerm, updateTerm, removeTerm }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-[24px] font-semibold text-text-primary">Academic year setup</h3>
        <p className="text-sm text-text-secondary mt-0.5">
          Define your academic calendar and term structure.
        </p>
      </div>

      <Input
        label="Academic Year"
        value={form.academicYear}
        onChange={(e) => updateField('academicYear', e.target.value)}
        iconLeft={Calendar}
        placeholder="e.g. 2025/2026"
      />

      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">
            Term Intervals
          </label>
          {form.terms.length < 4 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addTerm}
              className="text-xs gap-1"
            >
              <Plus className="h-3 w-3" /> Add New Term
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {form.terms.map((term, i) => (
            <div
              key={i}
              className="relative rounded-xl border border-border bg-background/40 p-4"
            >
              {form.terms.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeTerm(i)}
                  className="absolute top-3 right-3 p-1 rounded-md text-text-muted hover:bg-danger-light hover:text-danger transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] uppercase font-bold text-text-secondary mb-1 block">
                    Term Name
                  </label>
                  <input
                    type="text"
                    value={term.name}
                    onChange={(e) => updateTerm(i, 'name', e.target.value)}
                    placeholder={`Term ${i + 1}`}
                    className="block w-full rounded-lg border border-border px-3 py-2 text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-text-secondary mb-1 block">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={term.startDate}
                    onChange={(e) => updateTerm(i, 'startDate', e.target.value)}
                    className="block w-full rounded-lg border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-text-secondary mb-1 block">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={term.endDate}
                    onChange={(e) => updateTerm(i, 'endDate', e.target.value)}
                    className="block w-full rounded-lg border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
