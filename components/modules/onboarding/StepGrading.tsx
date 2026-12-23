'use client';

import { Plus, X, Percent, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { FormData } from './types';

interface Props {
  form: Pick<FormData, 'gradingMode' | 'boundaries'>;
  updateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void;
  addBoundary: () => void;
  updateBoundary: (index: number, field: string, value: string) => void;
  removeBoundary: (index: number) => void;
}

export function StepGrading({ form, updateField, addBoundary, updateBoundary, removeBoundary }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-[24px] font-semibold text-text-primary">Grading setup</h3>
        <p className="text-sm text-text-secondary mt-0.5">
          Choose how student performance is assessed and reported.
        </p>
      </div>

      <div>
        <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-2 block">
          Grading Mode
        </label>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'PERCENTAGE' as const, label: 'Percentage', icon: Percent, desc: 'Numerical scores out of 100' },
            { value: 'LETTER' as const, label: 'Letter Grade', icon: FileText, desc: 'A-F with custom boundaries' },
          ].map((mode) => {
            const Icon = mode.icon;
            const selected = form.gradingMode === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => updateField('gradingMode', mode.value)}
                className={`relative flex items-center gap-3 rounded-xl border-2 p-4 transition-all ${
                  selected
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border bg-surface text-text-secondary hover:border-primary/30 hover:bg-primary-light/30'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <div className="text-left">
                  <p className="text-sm font-bold">{mode.label}</p>
                  <p className="text-[10px] text-text-muted">{mode.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {form.gradingMode === 'LETTER' && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary">
              Grade Boundaries
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addBoundary}
              className="text-xs gap-1"
            >
              <Plus className="h-3 w-3" /> Add Custom Row
            </Button>
          </div>

          <div className="space-y-2">
            {form.boundaries.map((b, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-xl border border-border bg-background/40 p-3"
              >
                <input
                  type="text"
                  value={b.label}
                  onChange={(e) => updateBoundary(i, 'label', e.target.value)}
                  placeholder="Grade"
                  className="w-20 rounded-xl border border-border px-3 py-1.5 text-center text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-bold uppercase"
                />
                <span className="text-xs font-semibold text-text-muted">Min</span>
                <input
                  type="number"
                  value={b.min}
                  onChange={(e) => updateBoundary(i, 'min', e.target.value)}
                  placeholder="0"
                  className="w-20 rounded-xl border border-border px-3 py-1.5 text-center text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
                  min="0"
                  max="100"
                />
                <span className="text-xs font-semibold text-text-muted">Max</span>
                <input
                  type="number"
                  value={b.max}
                  onChange={(e) => updateBoundary(i, 'max', e.target.value)}
                  placeholder="100"
                  className="w-20 rounded-xl border border-border px-3 py-1.5 text-center text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
                  min="0"
                  max="100"
                />
                {form.boundaries.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeBoundary(i)}
                    className="p-1.5 rounded-md text-text-muted hover:bg-danger-light hover:text-danger transition-colors ml-auto"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
