'use client';

import { Building2, MapPin, Mail } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import type { FormData, SchoolTypeOption } from './types';

interface Props {
  form: Pick<FormData, 'name' | 'type' | 'address' | 'contactEmail'>;
  updateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void;
  schoolTypes: readonly SchoolTypeOption[];
}

export function StepSchoolDetails({ form, updateField, schoolTypes }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-[24px] font-semibold text-text-primary">School details</h3>
        <p className="text-sm text-text-secondary mt-0.5">
          Basic information about your institution.
        </p>
      </div>

      <Input
        label="School Name"
        value={form.name}
        onChange={(e) => updateField('name', e.target.value)}
        iconLeft={Building2}
        placeholder="e.g. Greenfield Academy"
      />

      <div>
        <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-2 block">
          School Type
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {schoolTypes.map((t) => {
            const Icon = t.icon;
            const selected = form.type === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => updateField('type', t.value)}
                className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all text-center ${
                  selected
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border bg-surface text-text-secondary hover:border-primary/30 hover:bg-primary-light/30'
                }`}
              >
                <Icon className="h-6 w-6" />
                <span className="text-sm font-bold">{t.label}</span>
                <span className="text-[10px] text-text-muted">{t.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Address"
          value={form.address}
          onChange={(e) => updateField('address', e.target.value)}
          iconLeft={MapPin}
          placeholder="123 School Street"
        />
        <Input
          label="Contact Email"
          type="email"
          value={form.contactEmail}
          onChange={(e) => updateField('contactEmail', e.target.value)}
          iconLeft={Mail}
          placeholder="admin@school.edu"
        />
      </div>
    </div>
  );
}
