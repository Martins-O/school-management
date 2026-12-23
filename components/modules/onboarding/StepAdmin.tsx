'use client';

import { User, Mail, Lock } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import type { FormData } from './types';

interface Props {
  form: Pick<FormData, 'adminFirstName' | 'adminLastName' | 'adminEmail' | 'adminPassword' | 'confirmPassword' | 'acceptedTos'>;
  updateField: <K extends keyof FormData>(key: K, value: FormData[K]) => void;
  getPasswordStrength: (password: string) => { label: string; pct: number; color: string };
}

export function StepAdmin({ form, updateField, getPasswordStrength }: Props) {
  const strength = form.adminPassword ? getPasswordStrength(form.adminPassword) : null;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-[24px] font-semibold text-text-primary">Admin account</h3>
        <p className="text-sm text-text-secondary mt-0.5">
          Create the master administrator account for your school.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="First Name"
          value={form.adminFirstName}
          onChange={(e) => updateField('adminFirstName', e.target.value)}
          iconLeft={User}
          placeholder="First name"
        />
        <Input
          label="Last Name"
          value={form.adminLastName}
          onChange={(e) => updateField('adminLastName', e.target.value)}
          iconLeft={User}
          placeholder="Last name"
        />
      </div>

      <Input
        label="Email Address"
        type="email"
        value={form.adminEmail}
        onChange={(e) => updateField('adminEmail', e.target.value)}
        iconLeft={Mail}
        placeholder="admin@school.edu"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Input
            label="Password"
            type="password"
            value={form.adminPassword}
            onChange={(e) => updateField('adminPassword', e.target.value)}
            iconLeft={Lock}
            placeholder="Min. 8 characters"
          />
          {strength && (
            <div className="mt-2">
              <div className="h-1.5 rounded-full bg-border overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${strength.color}`}
                  style={{ width: `${strength.pct}%` }}
                />
              </div>
              <p className="text-[10px] font-semibold text-text-muted mt-1">
                Password Strength: <span className={strength.color.replace('bg-', 'text-')}>{strength.label}</span>
              </p>
            </div>
          )}
        </div>

        <Input
          label="Confirm Password"
          type="password"
          value={form.confirmPassword}
          onChange={(e) => updateField('confirmPassword', e.target.value)}
          iconLeft={Lock}
          placeholder="Repeat password"
        />
      </div>

      {form.confirmPassword && form.adminPassword !== form.confirmPassword && (
        <p className="text-xs font-semibold text-danger mt-1">Passwords do not match</p>
      )}

      <label className="flex items-start gap-3 cursor-pointer group">
        <input
          type="checkbox"
          checked={form.acceptedTos}
          onChange={(e) => updateField('acceptedTos', e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
        />
        <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
          I accept the{' '}
          <span className="text-primary font-semibold underline underline-offset-2">
            Terms of Service
          </span>{' '}
          and{' '}
          <span className="text-primary font-semibold underline underline-offset-2">
            Privacy Policy
          </span>
        </span>
      </label>
    </div>
  );
}
