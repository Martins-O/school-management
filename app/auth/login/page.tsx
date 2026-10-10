'use client';

import { useState, FormEvent, Suspense } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthSplitLayout } from '@/components/public/AuthSplitLayout';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle 
} from 'lucide-react';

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

      const session = await getSession()
      if (session?.user?.role === 'SUPER_ADMIN') {
        router.push('/admin/schools')
      } else {
        router.push('/dashboard')
      }
    } catch {
      setError('An unexpected server error occurred.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitLayout>
      <div className="w-full max-w-md mx-auto space-y-6">
        
        {/* Sign In Header Slogans */}
        <div>
          <h2 className="font-display text-3xl font-black text-text-primary tracking-tight">Welcome Back</h2>
          <p className="text-sm text-text-secondary mt-1.5 leading-normal">
            Sign in to access your administrative dashboard or grading workspace.
          </p>
        </div>

        {/* Premium Login Form Card */}
        <div className="bg-white p-7 sm:p-8 rounded-3xl border border-border shadow-xs space-y-6">
          
          {error && (
            <div className="rounded-2xl bg-danger/5 border border-danger/25 p-3.5 text-xs font-medium text-danger flex items-start gap-2.5 shadow-inner">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Email Address Input */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs uppercase font-extrabold tracking-wider text-text-secondary block">
                Official Email
              </label>
              <div className="relative rounded-xl shadow-xs">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <Mail className="h-4.5 w-4.5 text-text-muted" />
                </div>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  aria-label="Official Email"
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

            {/* Password Input */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label htmlFor="login-password" className="text-xs uppercase font-extrabold tracking-wider text-text-secondary block">
                  Password
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-bold text-primary hover:underline"
                >
                  Forgot?
                </Link>
              </div>
              <div className="relative rounded-xl shadow-xs">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <Lock className="h-4.5 w-4.5 text-text-muted" />
                </div>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-label="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={loading}
                  className="block w-full rounded-xl border border-border pl-10 pr-10 py-2.5 text-sm text-text-primary placeholder-text-muted transition-all focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-40 disabled:bg-background disabled:text-text-muted"
                  style={{ height: '44px' }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-text-muted hover:text-text-primary rounded-r-xl focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            {/* Remember Me Toggle */}
            <div className="flex items-center">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4.5 w-4.5 rounded border-border text-primary focus:ring-primary focus:ring-offset-2 transition-all cursor-pointer"
                />
                <span className="text-xs font-bold text-text-secondary leading-none">Keep me signed in</span>
              </label>
            </div>

            {/* Submit Button */}
            <Button 
              type="submit" 
              loading={loading} 
              className="w-full flex items-center justify-center gap-2 group h-11"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In to Workspace'}</span>
              {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
            </Button>

          </form>
        </div>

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
