'use client';

import { Globe, Check, Loader2, X as XIcon } from 'lucide-react';
import type { FormData } from './types';

interface Props {
  form: Pick<FormData, 'slug'>;
  slugChecking: boolean;
  slugAvailable: boolean | null;
  handleSlugChange: (value: string) => void;
  appDomain: string;
}

const RESERVED_SLUGS = new Set(['www', 'app', 'admin']);

export function StepDomain({ form, slugChecking, slugAvailable, handleSlugChange, appDomain }: Props) {
  const isReserved = RESERVED_SLUGS.has(form.slug);

  const slugStatusIcon = () => {
    if (slugChecking) return <Loader2 className="h-4 w-4 animate-spin text-text-muted" />;
    if (slugAvailable === true) return <Check className="h-4 w-4 text-success" />;
    if (slugAvailable === false) return <XIcon className="h-4 w-4 text-danger" />;
    return null;
  };

  const slugStatusText = () => {
    if (slugChecking) return 'Checking availability...';
    if (slugAvailable === true) return 'Subdomain is available';
    if (slugAvailable === false) return 'Subdomain is already taken';
    return null;
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-[24px] font-semibold text-text-primary">Subdomain setup</h3>
        <p className="text-sm text-text-secondary mt-0.5">
          Choose your school&apos;s unique web address.
        </p>
      </div>

      <div>
        <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary mb-2 block">
          Subdomain Slug
        </label>
        <div className="relative">
          <Globe className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={form.slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="your-school"
            className="block w-full rounded-xl border border-border pl-10 pr-10 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
          />
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {slugStatusIcon()}
          </div>
        </div>
        {form.slug && (slugAvailable !== null || isReserved) && (
          <div className="flex items-center gap-2 mt-1.5">
            {slugStatusIcon()}
            <span className={`text-xs font-medium ${slugAvailable === true ? 'text-success' : slugAvailable === false ? 'text-danger' : 'text-text-muted'}`}>
              {isReserved ? 'This subdomain is reserved' : slugStatusText()}
            </span>
          </div>
        )}
      </div>

      <div className="rounded-xl bg-background border border-border p-4">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">Your Portal URL</p>
        <p className="text-sm font-mono font-bold text-text-primary">
          https://{form.slug || 'your-school'}.{appDomain}
        </p>
        <p className="text-[11px] text-text-muted mt-1">
          Only lowercase letters, numbers, and hyphens. 2-30 characters.
        </p>
      </div>
    </div>
  );
}
