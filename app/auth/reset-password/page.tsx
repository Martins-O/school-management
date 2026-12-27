'use client';

import { useState, FormEvent, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthSplitLayout } from '@/components/public/AuthSplitLayout';
import { Button } from '@/components/ui/Button';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle, ArrowLeft, KeyRound } from 'lucide-react';
import Link from 'next/link';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (!token.trim()) {
      setError('Enter the reset code from your email.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim(), password }),
      });

      const data = await res.json();
      if (!data.success) {
        setError(data.error || 'Something went wrong');
        return;
      }

      setDone(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <AuthSplitLayout>
        <div className="w-full">
          <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-md">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-success-light text-success">
              <CheckCircle className="h-7 w-7" />
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-text-primary">Password reset</h1>
            <p className="mt-2 text-sm leading-relaxed text-text-secondary">
              Your password has been reset. You can now sign in with your new password.
            </p>
            <Link
              href="/auth/login"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Go to sign in
            </Link>
          </div>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout>
      <div className="w-full space-y-6">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Account security
          </span>
          <h1 className="mt-2 font-display text-[34px] font-semibold leading-tight tracking-tight text-text-primary">
            Choose a new password
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            Enter the reset code from your email, then choose a new password.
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
              <label htmlFor="reset-token" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Reset code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  id="reset-token"
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste the code from your email"
                  required
                  disabled={loading}
                  autoComplete="one-time-code"
                  className="block h-11 w-full rounded-xl border border-border-strong/80 bg-surface pl-10 pr-4 text-sm text-text-primary shadow-xs transition-all placeholder:text-text-muted hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-background disabled:text-text-muted"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                New password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  id="reset-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                  disabled={loading}
                  autoComplete="new-password"
                  className="block h-11 w-full rounded-xl border border-border-strong/80 bg-surface pl-10 pr-11 text-sm text-text-primary shadow-xs transition-all placeholder:text-text-muted hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-background disabled:text-text-muted"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-text-muted transition-colors hover:text-text-primary focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  id="reset-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  required
                  disabled={loading}
                  autoComplete="new-password"
                  className="block h-11 w-full rounded-xl border border-border-strong/80 bg-surface pl-10 pr-4 text-sm text-text-primary shadow-xs transition-all placeholder:text-text-muted hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-background disabled:text-text-muted"
                />
              </div>
            </div>

            <Button type="submit" loading={loading} disabled={!token.trim()} className="h-11 w-full">
              {loading ? 'Resetting...' : 'Reset password'}
            </Button>
          </form>

          <div className="mt-6 border-t border-border pt-5 text-center">
            <Link href="/auth/login" className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </AuthSplitLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}