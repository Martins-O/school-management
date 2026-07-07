'use client';

import { useState, FormEvent, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthSplitLayout } from '@/components/public/AuthSplitLayout';
import { Button } from '@/components/ui/Button';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (!token) {
      setError('Missing reset token. Use the link from your email.');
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
        body: JSON.stringify({ token, password }),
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
        <div className="w-full max-w-md mx-auto">
          <div className="bg-white p-8 rounded-3xl border border-border shadow-xs text-center space-y-4">
            <CheckCircle className="h-12 w-12 text-success mx-auto" />
            <h2 className="font-display text-2xl font-black text-text-primary">Password Reset</h2>
            <p className="text-sm text-text-secondary">Your password has been reset successfully.</p>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline mt-4"
            >
              <ArrowLeft className="h-4 w-4" /> Sign In
            </Link>
          </div>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout>
      <div className="w-full max-w-md mx-auto space-y-6">
        <div>
          <h2 className="font-display text-3xl font-black text-text-primary tracking-tight">Reset Password</h2>
          <p className="text-sm text-text-secondary mt-1.5">Choose a new password for your account.</p>
        </div>

        <div className="bg-white p-7 sm:p-8 rounded-3xl border border-border shadow-xs space-y-6">
          {error && (
            <div className="rounded-2xl bg-danger/5 border border-danger/25 p-3.5 text-xs font-medium text-danger flex items-start gap-2.5">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!token && (
            <div className="rounded-2xl bg-warning/5 border border-warning/25 p-3.5 text-xs font-medium text-warning flex items-start gap-2.5">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span>No reset token found. Use the link from your reset email.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary block">
                New Password
              </label>
              <div className="relative rounded-xl shadow-xs">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <Lock className="h-4.5 w-4.5 text-text-muted" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  required
                  disabled={loading || !token}
                  className="block w-full rounded-xl border border-border pl-10 pr-10 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 disabled:bg-background disabled:text-text-muted"
                  style={{ height: '44px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-text-muted hover:text-text-primary focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary block">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                required
                disabled={loading || !token}
                className="block w-full rounded-xl border border-border px-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 disabled:bg-background disabled:text-text-muted"
                style={{ height: '44px' }}
              />
            </div>

            <Button
              type="submit"
              loading={loading}
              disabled={!token}
              className="w-full flex items-center justify-center gap-2 h-11"
            >
              <span>{loading ? 'Resetting...' : 'Reset Password'}</span>
            </Button>
          </form>

          <p className="text-center">
            <Link href="/auth/login" className="text-xs font-bold text-primary hover:underline">
              <ArrowLeft className="h-3.5 w-3.5 inline mr-1" /> Back to Sign In
            </Link>
          </p>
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
