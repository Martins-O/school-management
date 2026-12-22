'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Building2, Globe, Mail, DollarSign, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const SCHOOL_TYPES = [
  { value: 'PRIMARY', label: 'Primary' },
  { value: 'SECONDARY', label: 'Secondary' },
  { value: 'BOTH', label: 'Both' },
];

const CURRENCIES = [
  { value: 'NGN', label: 'NGN (₦)' },
  { value: 'GBP', label: 'GBP (£)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'KES', label: 'KES (KSh)' },
  { value: 'GHS', label: 'GHS (₵)' },
  { value: 'ZAR', label: 'ZAR (R)' },
];

export default function OnboardSchoolPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [schoolUrl, setSchoolUrl] = useState('');

  const [form, setForm] = useState({
    name: '',
    slug: '',
    type: 'PRIMARY' as string,
    currency: 'NGN',
    contactEmail: '',
    adminFirstName: '',
    adminLastName: '',
    adminEmail: '',
    adminPassword: '',
  });

  useEffect(() => {
    if (status === 'authenticated' && session?.user?.role !== 'SUPER_ADMIN') {
      router.push('/dashboard');
    }
  }, [status, session, router]);

  if (status === 'loading' || session?.user?.role !== 'SUPER_ADMIN') {
    return null;
  }

  function update(key: string, value: string) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'name') {
        next.slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Failed to create school');
        return;
      }

      setSchoolUrl(`http://${form.slug}.localhost:3000`);
      setSuccess(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-6">
      <div>
        <h1 className="text-2xl font-black text-text-primary">Onboard New School</h1>
        <p className="text-sm text-text-secondary mt-1">Create a new school tenant with its admin account.</p>
      </div>

      {success ? (
        <div className="bg-surface rounded-3xl border border-border shadow-xs p-7 sm:p-8 space-y-5">
          <div className="flex items-center gap-3 text-success">
            <CheckCircle className="h-8 w-8" />
            <div>
              <p className="font-bold text-text-primary">School Created Successfully</p>
              <p className="text-sm text-text-secondary">{form.name} is ready</p>
            </div>
          </div>

          <div className="bg-background rounded-2xl p-4 text-sm space-y-2">
            <p><strong>School URL:</strong> {schoolUrl}</p>
            <p><strong>Admin Email:</strong> {form.adminEmail}</p>
          </div>

          <Button onClick={() => { setSuccess(false); setForm({ name: '', slug: '', type: 'PRIMARY', currency: 'NGN', contactEmail: '', adminFirstName: '', adminLastName: '', adminEmail: '', adminPassword: '' }); }} variant="outline" className="w-full">
            Onboard Another School
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-surface rounded-3xl border border-border shadow-xs p-7 sm:p-8 space-y-6">
          {error && (
            <div className="rounded-2xl bg-danger/5 border border-danger/25 p-3.5 text-xs font-medium text-danger flex items-start gap-2.5">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <fieldset className="space-y-3.5">
            <legend className="text-sm font-bold text-text-primary uppercase tracking-wider">School Details</legend>

            <div>
              <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">School Name</label>
              <div className="relative">
                <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="e.g. Sunshine Academy"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">URL Slug</label>
              <div className="relative">
                <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="sunshine-academy"
                  required
                />
              </div>
              <p className="text-xs text-text-muted mt-1">URL: http://{form.slug || 'slug'}.localhost:3000</p>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">Type</label>
                <select
                  value={form.type}
                  onChange={(e) => update('type', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                >
                  {SCHOOL_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">Currency</label>
                <div className="relative">
                  <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                  <select
                    value={form.currency}
                    onChange={(e) => update('currency', e.target.value)}
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">Contact Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => update('contactEmail', e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="admin@sunshine.edu"
                  required
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-3.5">
            <legend className="text-sm font-bold text-text-primary uppercase tracking-wider">Admin Account</legend>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">First Name</label>
                <input
                  type="text"
                  value={form.adminFirstName}
                  onChange={(e) => update('adminFirstName', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="John"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">Last Name</label>
                <input
                  type="text"
                  value={form.adminLastName}
                  onChange={(e) => update('adminLastName', e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="Doe"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-muted" />
                <input
                  type="email"
                  value={form.adminEmail}
                  onChange={(e) => update('adminEmail', e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  placeholder="john.doe@sunshine.edu"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-text-secondary uppercase tracking-wider block mb-1.5">Password</label>
              <input
                type="password"
                value={form.adminPassword}
                onChange={(e) => update('adminPassword', e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-background border border-border text-sm font-medium text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                placeholder="Min 8 characters"
                minLength={8}
                required
              />
            </div>
          </fieldset>

          <Button type="submit" loading={loading} className="w-full">
            <Building2 className="h-4 w-4 mr-2" />
            {loading ? 'Creating...' : 'Create School'}
          </Button>
        </form>
      )}
    </div>
  );
}
