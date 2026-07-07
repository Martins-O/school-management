'use client';

import { useState, FormEvent } from 'react';
import { AuthSplitLayout } from '@/components/public/AuthSplitLayout';
import { Button } from '@/components/ui/Button';
import { Mail, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';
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
      <div className="w-full max-w-md mx-auto space-y-6">
        {sent ? (
          <div className="bg-white p-8 rounded-3xl border border-border shadow-xs text-center space-y-4">
            <CheckCircle className="h-12 w-12 text-success mx-auto" />
            <h2 className="font-display text-2xl font-black text-text-primary">Check Your Email</h2>
            <p className="text-sm text-text-secondary">
              If an account exists for <strong>{email}</strong> at this school, we&apos;ve sent a password reset link. It expires in 1 hour.
            </p>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline mt-4"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Sign In
            </Link>
          </div>
        ) : (
          <>
            <div>
              <h2 className="font-display text-3xl font-black text-text-primary tracking-tight">Forgot Password</h2>
              <p className="text-sm text-text-secondary mt-1.5">
                Enter your email and school slug to receive a reset link.
              </p>
            </div>

            <div className="bg-white p-7 sm:p-8 rounded-3xl border border-border shadow-xs space-y-6">
              {error && (
                <div className="rounded-2xl bg-danger/5 border border-danger/25 p-3.5 text-xs font-medium text-danger flex items-start gap-2.5">
                  <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary block">
                    Email Address
                  </label>
                  <div className="relative rounded-xl shadow-xs">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                      <Mail className="h-4.5 w-4.5 text-text-muted" />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@school.com"
                      required
                      disabled={loading}
                      className="block w-full rounded-xl border border-border pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 disabled:bg-background disabled:text-text-muted"
                      style={{ height: '44px' }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs uppercase font-extrabold tracking-wider text-text-secondary block">
                    School Slug
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="e.g. educare"
                    required
                    disabled={loading}
                    className="block w-full rounded-xl border border-border px-4 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 disabled:bg-background disabled:text-text-muted"
                    style={{ height: '44px' }}
                  />
                </div>

                <Button type="submit" loading={loading} className="w-full flex items-center justify-center gap-2 h-11">
                  <span>{loading ? 'Sending...' : 'Send Reset Link'}</span>
                </Button>
              </form>

              <p className="text-center">
                <Link href="/auth/login" className="text-xs font-bold text-primary hover:underline">
                  <ArrowLeft className="h-3.5 w-3.5 inline mr-1" /> Back to Sign In
                </Link>
              </p>
            </div>
          </>
        )}
      </div>
    </AuthSplitLayout>
  );
}
