'use client';

import { useState, FormEvent, Suspense } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthSplitLayout } from '@/components/public/AuthSplitLayout';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, Globe } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const schoolSlug = searchParams.get('slug') || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all credentials.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const result = await signIn('credentials', {
        email,
        password,
        slug: schoolSlug,
        rememberMe: rememberMe ? 'true' : 'false',
        redirect: false,
      });

      if (result?.error) {
        setError('Invalid email or password. Please verify and try again.');
        return;
      }

      const session = await getSession();
      if (session?.user?.role === 'SUPER_ADMIN') {
        router.push('/admin/schools');
      } else {
        router.push('/dashboard');
      }
    } catch {
      setError('An unexpected server error occurred.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitLayout>
      <div className="w-full space-y-6">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            Welcome back
          </span>
          <h1 className="mt-2 font-display text-[34px] font-semibold leading-tight tracking-tight text-text-primary">
            Sign in to your school
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-text-secondary">
            Enter your staff account details to open your workspace.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-md sm:p-7">
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger-light px-3.5 py-3 text-xs font-medium text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!schoolSlug && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary-light px-3.5 py-3 text-xs text-text-secondary">
              <Globe className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                No school selected. You can still sign in with your email if you use a custom portal, or{' '}
                <Link href="/portal" className="font-semibold text-primary hover:underline">find your school</Link>.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Official email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  aria-label="Official Email"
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
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  Password
                </label>
                <Link href="/auth/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  disabled={loading}
                  className="block h-11 w-full rounded-xl border border-border-strong/80 bg-surface pl-10 pr-11 text-sm text-text-primary shadow-xs transition-all placeholder:text-text-muted hover:border-border-strong focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:bg-background disabled:text-text-muted"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-text-muted transition-colors hover:text-text-primary focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong text-primary focus:ring-primary/30"
              />
              <span className="text-xs font-medium text-text-secondary">Keep me signed in</span>
            </label>

            <Button
              type="submit"
              loading={loading}
              className="group h-11 w-full"
            >
              <span>{loading ? 'Signing in...' : 'Sign in to workspace'}</span>
              {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
            </Button>
          </form>

          <div className="mt-6 border-t border-border pt-5 text-center">
            <p className="text-xs text-text-secondary">
              Looking for another school?{' '}
              <Link href="/portal" className="font-semibold text-primary hover:underline">Use the portal finder</Link>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-text-secondary">
          New to EDUControl?{' '}
          <Link href="/onboarding" className="font-semibold text-primary hover:underline">Set up a school workspace</Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
