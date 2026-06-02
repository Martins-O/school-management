'use client';

import { ShieldCheck, BookOpen, GraduationCap, Coins } from 'lucide-react';

interface AuthSplitLayoutProps {
  children: React.ReactNode;
  schoolName?: string;
}

export function AuthSplitLayout({ children, schoolName }: AuthSplitLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Left branding panel — hidden on mobile */}
      <div className="hidden lg:flex lg:w-[40%] bg-primary flex-col justify-between p-12 text-white relative overflow-hidden shrink-0">
        {/* Subtle decorative background circles and grid overlay */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-white" />
          <div className="absolute bottom-20 right-10 w-56 h-56 rounded-full bg-white" />
        </div>
        <div className="absolute inset-0 bg-grid-white/[0.03] bg-[size:20px_20px]" />

        {/* Top: Branding logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm shadow-sm border border-white/10">
            <span className="text-xl font-black text-white">E</span>
          </div>
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight leading-none">EduCore</h1>
            <span className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1 block">SaaS Platform</span>
          </div>
        </div>

        {/* Middle: Feature highlights & slogan */}
        <div className="relative z-10 my-auto max-w-md space-y-8">
          <div>
            <span className="text-[10px] uppercase font-extrabold tracking-widest text-white/50 block mb-2">School Management</span>
            <h2 className="text-3xl font-extrabold tracking-tight leading-tight text-white">
              {schoolName ? `Access ${schoolName}` : 'Operational Excellence in Education'}
            </h2>
            <p className="text-sm text-white/80 leading-relaxed mt-3">
              Deploy and manage records with institutional grade correctness. Your unified database for registries, classes, grades, and finance templates.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex gap-3 bg-white/5 backdrop-blur-xs p-3.5 rounded-2xl border border-white/10 shadow-xs">
              <div className="h-9 w-9 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-white block">Student Registry & Attendance</span>
                <span className="text-[11px] text-white/70 leading-normal mt-0.5 block">Legally required record-keeping with ironclad data integrity.</span>
              </div>
            </div>

            <div className="flex gap-3 bg-white/5 backdrop-blur-xs p-3.5 rounded-2xl border border-white/10 shadow-xs">
              <div className="h-9 w-9 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-white block">Grade & Session Tracking</span>
                <span className="text-[11px] text-white/70 leading-normal mt-0.5 block">Automated report card templates and custom letter conversion.</span>
              </div>
            </div>

            <div className="flex gap-3 bg-white/5 backdrop-blur-xs p-3.5 rounded-2xl border border-white/10 shadow-xs">
              <div className="h-9 w-9 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
                <Coins className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-white block">Financial Billing & Invoices</span>
                <span className="text-[11px] text-white/70 leading-normal mt-0.5 block">Automated class fees generation and comprehensive ledger audits.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom: Trust indicator */}
        <div className="relative z-10 pt-6 border-t border-white/10 flex items-center gap-2 text-xs text-white/70">
          <ShieldCheck className="h-4.5 w-4.5 text-white shrink-0" />
          <span>100% tenant-isolated multi-school security protocol</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col items-center justify-center bg-background p-6 lg:p-12 min-h-screen">
        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white text-base font-black shadow-sm">
            E
          </div>
          <span className="font-display text-xl font-bold text-text-primary">EduCore</span>
        </div>
        <div className="w-full max-w-md">
          {children}
        </div>
      </div>
    </div>
  );
}
