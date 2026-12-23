'use client';

import Link from 'next/link';
import { ShieldCheck, BookOpen, GraduationCap, ArrowLeft, Check } from 'lucide-react';

interface AuthSplitLayoutProps {
  children: React.ReactNode;
  schoolName?: string;
}

export function AuthSplitLayout({ children, schoolName }: AuthSplitLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Brand panel */}
      <aside className="relative hidden w-[44%] shrink-0 flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex xl:p-14">
        <div className="pointer-events-none absolute inset-0 bg-grid-white bg-grid opacity-50" />
        <div className="pointer-events-none absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />

        <Link href="/" className="relative z-10 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/15">
            <GraduationCap className="h-5 w-5 text-white" />
          </span>
          <span className="font-display text-[26px] font-semibold leading-none tracking-tight text-white">
            EDU<span className="text-primary">Control</span>
          </span>
        </Link>

        <div className="relative z-10 my-auto max-w-md py-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
            <BookOpen className="h-3.5 w-3.5" /> School workspace
          </span>
          <h2 className="mt-5 text-balance font-display text-[38px] font-semibold leading-[1.12] tracking-tight text-white xl:text-[44px]">
            {schoolName ? `Welcome back to ${schoolName}` : 'A calmer way to run your school.'}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Attendance registers, grade sheets, report cards, and fee records — together in one secure workspace for your school.
          </p>

          <div className="mt-8 space-y-3">
            {[
              { icon: GraduationCap, label: 'Students, classes and attendance in one place' },
              { icon: BookOpen, label: 'Grades and report cards ready each term' },
              { icon: ShieldCheck, label: 'Each school’s records stay fully separate' },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3.5 backdrop-blur-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <span className="text-xs font-medium leading-relaxed text-white/85">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/60">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 text-primary" /> Tenant-isolated by design
          </span>
          <Link href="/" className="inline-flex items-center gap-1.5 text-white/70 transition-colors hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to home
          </Link>
        </div>
      </aside>

      {/* Form panel */}
      <main className="relative flex min-h-screen flex-1 flex-col items-center justify-center bg-background p-6 sm:p-10 lg:p-14">
        <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-primary/5 blur-3xl" />

        <div className="relative mb-8 flex w-full max-w-md items-center justify-between lg:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display text-[22px] font-semibold tracking-tight text-text-primary">
              EDU<span className="text-primary">Control</span>
            </span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        </div>

        <div className="relative w-full max-w-md">{children}</div>

        <p className="relative mt-8 text-center text-[11px] text-text-muted">
          Protected by role-based access and tenant-scoped sessions.
        </p>
      </main>
    </div>
  );
}
