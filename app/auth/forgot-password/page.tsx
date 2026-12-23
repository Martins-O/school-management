'use client';

import { useState, FormEvent } from 'react';
import { AuthSplitLayout } from '@/components/public/AuthSplitLayout';
import { Button } from '@/components/ui/Button';
import { Mail, ArrowLeft, CheckCircle, AlertCircle, Globe } from 'lucide-react';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [slug, setSlug] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !slug) {
      setError('Please fill in all fields.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, slug }),
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Something went wrong');
        return;
      }

      setSent(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitLayout>
      <div className="w-full space-y-6">
        {sent ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-md">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-success-light text-success">
              <CheckCircle className="h-7 w-7" />
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-text-primary">Check your email</h1>
            <p className="mt-2 text-sm leading-relaxed text-text-secondary">
              If an account exists for <strong className="font-semibold text-text-primary">{email}</strong> at this school, we sent a password reset link. It expires in 1 hour.
            </p>
            <Link
              href="/auth/login"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                Account help
              </span>
              <h1 className="mt-2 font-display text-[34px] font-semibold leading-tight tracking-tight text-text-primary">
                Forgot your password?
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                Enter your email and school slug. We will send you a link to choose a new password.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-6 shadow-md sm:p-7">
              {error && (
                <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger-light px-3.5 py-3 text-xs font-medium text-danger">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                    <input
                      id="forgot-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@school.edu"
                      required
                      disabled={loading}
                      className="block h-11 w-full rounded-xl border border-border-strong/80 bg-surface pl-10 pr-4 text-sm text-text-primary shadow-xs transition-all placeholder:text-text-muted hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-background disabled:text-text-muted"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="forgot-slug" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    School slug
                  </label>
                  <div className="relative">
                    <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                    <input
                      id="forgot-slug"
                      type="text"
                      value={slug}
                      onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                      placeholder="e.g. brightfuture"
                      required
                      disabled={loading}
                      className="block h-11 w-full rounded-xl border border-border-strong/80 bg-surface pl-10 pr-4 font-mono text-sm text-text-primary shadow-xs transition-all placeholder:font-sans placeholder:text-text-muted hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-background disabled:text-text-muted"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-text-muted">
                    This is the first part of your school portal address.
                  </p>
                </div>

                <Button type="submit" loading={loading} className="h-11 w-full">
                  {loading ? 'Sending...' : 'Send reset link'}
                </Button>
              </form>

              <div className="mt-6 border-t border-border pt-5 text-center">
                <Link href="/auth/login" className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </AuthSplitLayout>
  );
}
