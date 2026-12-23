'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ArrowLeft,
  Globe,
  ShieldCheck,
  GraduationCap,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const SAMPLE_SLUGS = ['educare', 'brightfuture'];

export default function PortalPage() {
  const router = useRouter();

  const [subdomainInput, setSubdomainInput] = useState('');
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugStatus, setSlugStatus] = useState<'idle' | 'found' | 'not-found' | 'error'>('idle');

  const handlePresetSlug = (slug: string) => {
    setSubdomainInput(slug);
  };

  useEffect(() => {
    if (!subdomainInput.trim()) {
      setSlugStatus('idle');
      return;
    }

    const cleanSlug = subdomainInput.toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (cleanSlug !== subdomainInput) {
      setSubdomainInput(cleanSlug);
    }

    const timer = setTimeout(async () => {
      setCheckingSlug(true);
      try {
        const res = await fetch(`/api/onboarding/check-slug?slug=${cleanSlug}`);
        const json = await res.json();

        if (json.success) {
          if (!json.data.available) {
            setSlugStatus('found');
          } else {
            setSlugStatus('not-found');
          }
        } else {
          setSlugStatus('error');
        }
      } catch {
        setSlugStatus('error');
      } finally {
        setCheckingSlug(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [subdomainInput]);

  const handleLaunchPortal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subdomainInput.trim() || slugStatus !== 'found') return;

    const slug = subdomainInput.toLowerCase().trim();
    router.push(`/auth/login?slug=${encodeURIComponent(slug)}`);
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-grid-dark bg-grid [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" />
      <div className="pointer-events-none absolute -left-24 top-24 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-accent/10 blur-3xl" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <button onClick={() => router.push('/')} className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="font-display text-[22px] font-semibold tracking-tight text-text-primary">
            EDU<span className="text-primary">Control</span>
          </span>
        </button>
        <button
          onClick={() => router.push('/')}
          className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-text-secondary shadow-xs transition-colors hover:border-primary/30 hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to home
        </button>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-10 sm:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="text-center lg:col-span-5 lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary-light px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              <Globe className="h-3.5 w-3.5" /> Portal finder
            </span>
            <h1 className="mt-5 text-balance font-display text-[40px] font-semibold leading-[1.08] tracking-tight text-text-primary sm:text-[48px]">
              Find your school&apos;s workspace.
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-text-secondary lg:mx-0">
              Enter your school&apos;s unique slug. We will check it and take you to the right sign-in page.
            </p>

            <div className="mt-8 hidden rounded-2xl border border-border bg-surface/70 p-5 text-left shadow-xs backdrop-blur-sm lg:block">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-text-primary">One address per school</p>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                    Your slug is the first part of your school&apos;s portal address, such as <span className="font-mono text-text-primary">brightfuture</span>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-[28px] border border-border bg-surface shadow-xl">
              <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5 sm:px-7">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-accent/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/60" />
                </div>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-text-muted">
                  Secure portal router
                </span>
              </div>

              <div className="space-y-6 p-6 sm:p-8">
                <form onSubmit={handleLaunchPortal} className="space-y-5">
                  <div>
                    <label htmlFor="school-slug" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-text-secondary">
                      School slug
                    </label>
                    <div className="relative">
                      <Globe className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-text-muted" />
                      <input
                        id="school-slug"
                        type="text"
                        required
                        placeholder="e.g. brightfuture"
                        value={subdomainInput}
                        onChange={(e) => setSubdomainInput(e.target.value)}
                        autoComplete="off"
                        spellCheck={false}
                        className="h-14 w-full rounded-2xl border border-border-strong/80 bg-background/50 pl-12 pr-4 font-mono text-base font-semibold tracking-wide text-text-primary shadow-xs transition-all placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-text-muted hover:border-border-strong focus:border-primary focus:bg-surface focus:outline-none focus:ring-4 focus:ring-primary/10"
                      />
                    </div>
                  </div>

                  <div className="flex min-h-[24px] items-center">
                    {subdomainInput.trim() ? (
                      checkingSlug ? (
                        <span className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Checking portal address...
                        </span>
                      ) : slugStatus === 'found' ? (
                        <span className="animate-in fade-in inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                          <CheckCircle2 className="h-4 w-4" /> School found. You can continue to sign in.
                        </span>
                      ) : slugStatus === 'not-found' ? (
                        <span className="animate-in fade-in inline-flex items-center gap-1.5 text-xs font-semibold text-warning">
                          <AlertCircle className="h-4 w-4" /> No school matches this slug. Check the spelling.
                        </span>
                      ) : slugStatus === 'error' ? (
                        <span className="animate-in fade-in inline-flex items-center gap-1.5 text-xs font-semibold text-danger">
                          <AlertCircle className="h-4 w-4" /> Connection error. Please try again.
                        </span>
                      ) : null
                    ) : (
                      <span className="text-xs text-text-muted">Type your school&apos;s unique slug above.</span>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={slugStatus !== 'found' || checkingSlug}
                    className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all active:scale-[0.99] ${
                      slugStatus === 'found'
                        ? 'bg-primary text-on-primary shadow-lg shadow-primary/15 hover:bg-primary-dark'
                        : 'cursor-not-allowed border border-border bg-background text-text-muted'
                    }`}
                  >
                    Continue to sign in <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="border-t border-border pt-5">
                  <p className="mb-3 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted">
                    Try a school slug
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {SAMPLE_SLUGS.map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => handlePresetSlug(slug)}
                        className="rounded-lg border border-border bg-background/50 px-3 py-2 font-mono text-[11px] font-medium text-text-secondary transition-colors hover:border-primary/30 hover:bg-primary-light hover:text-primary"
                      >
                        {slug}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-text-secondary">
              Don&apos;t have a school workspace yet?{' '}
              <button
                onClick={() => router.push('/onboarding')}
                className="font-semibold text-primary hover:underline"
              >
                Set one up here
              </button>
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-6xl px-5 py-6 text-center text-[11px] text-text-muted sm:px-8">
        EDUControl · School Management System
      </footer>
    </div>
  );
}
