'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import {
  Users,
  BookOpen,
  GraduationCap,
  Banknote,
  ArrowRight,
  Check,
  ShieldCheck,
  ClipboardCheck,
  BarChart3,
  FileText,
  Lock,
  Menu,
  X,
  Sparkles,
  ChevronDown,
  Sun,
  Moon,
  CalendarDays,
  ScrollText,
  Layers,
} from 'lucide-react';

interface FeatureTab {
  id: string;
  title: string;
  icon: React.ReactNode;
  tagline: string;
  description: string;
  points: string[];
  preview: React.ReactNode;
}

const faqs = [
  {
    q: 'How is each school’s data kept separate?',
    a: 'Every school is its own tenant. Every school data query is filtered by the school ID from the signed-in session. A user from one school cannot read or change records from another school.',
  },
  {
    q: 'Can we use our own grading system?',
    a: 'Yes. Choose percentage scores or letter grades with your own boundaries during onboarding. Raw scores are always stored, so the display can change later without losing data.',
  },
  {
    q: 'How do staff reach their school portal?',
    a: 'Each school picks a unique subdomain, called its slug, during setup. Staff open the portal finder, enter the slug, and sign in to their own school workspace.',
  },
  {
    q: 'Are report cards ready to print?',
    a: 'Yes. EDUControl builds A4 report cards with student details, term grades, attendance, remarks, and the class teacher name. Download one student or export the whole class.',
  },
];

const previewCard =
  'flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm';

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#workflow', label: 'How it works' },
  { href: '#security', label: 'Security' },
  { href: '#faqs', label: 'FAQs' },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState('students');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const featuresTabs: FeatureTab[] = [
    {
      id: 'students',
      title: 'Students',
      icon: <Users className="h-4 w-4" />,
      tagline: 'One record for every learner',
      description:
        'Keep enrollment, guardians, classes, and status in one place. Find any student in seconds and keep records clean from first day to graduation.',
      points: [
        'Complete profiles with guardian contacts and enrollment dates',
        'Class assignment and reassignment in a few clicks',
        'Withdrawal workflow that keeps student history intact',
        'Search, filters, and printable student ID cards',
      ],
      preview: (
        <div className={previewCard}>
          <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
              <Users className="h-4 w-4 text-primary" /> Student directory
            </div>
            <span className="rounded-full bg-success-light px-2.5 py-1 text-[10px] font-semibold text-success">
              Active only
            </span>
          </div>
          <div className="flex-1 space-y-2.5 p-5">
            {[
              { name: 'Alice Johnson', meta: 'Primary 3A · STU-2026-0014', status: 'Active' },
              { name: 'Ifeanyi Okafor', meta: 'Primary 2A · STU-2026-0027', status: 'Active' },
              { name: 'Lucas Martins', meta: 'JSS 1A · STU-2025-0082', status: 'Withdrawn' },
            ].map((student) => (
              <div
                key={student.name}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 px-3.5 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-[11px] font-semibold text-primary">
                    {student.name.split(' ').map((n) => n[0]).join('')}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-text-primary">{student.name}</p>
                    <p className="truncate text-[10px] text-text-muted">{student.meta}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    student.status === 'Active'
                      ? 'bg-success-light text-success'
                      : 'bg-background text-text-muted'
                  }`}
                >
                  {student.status}
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-border px-5 py-3 text-[11px] text-text-muted">
            <span>Showing 3 of 842 students</span>
            <span className="font-semibold text-primary">View all</span>
          </div>
        </div>
      ),
    },
    {
      id: 'academics',
      title: 'Academics',
      icon: <BookOpen className="h-4 w-4" />,
      tagline: 'Grades, subjects and timetables',
      description:
        'Set up subjects and weekly timetables, then enter scores on one clean sheet. EDUControl turns raw marks into the grades your school defines.',
      points: [
        'Flexible terms and academic year setup',
        'Letter or percentage grading with custom boundaries',
        'Timetable by class, subject, teacher and day',
        'Bulk grade entry with instant grade preview',
      ],
      preview: (
        <div className={previewCard}>
          <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
              <GraduationCap className="h-4 w-4 text-primary" /> Grade sheet
            </div>
            <span className="rounded-full bg-primary-light px-2.5 py-1 text-[10px] font-semibold text-primary">
              JSS 1A · Mathematics
            </span>
          </div>
          <div className="flex-1 p-5">
            <div className="mb-3 grid grid-cols-[1fr_auto_auto] gap-4 border-b border-border pb-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              <span>Student</span>
              <span>Score</span>
              <span>Grade</span>
            </div>
            <div className="space-y-3">
              {[
                { name: 'Alice Johnson', score: '88', grade: 'A', tone: 'bg-success-light text-success' },
                { name: 'Ifeanyi Okafor', score: '62', grade: 'B', tone: 'bg-info-light text-info' },
                { name: 'Daniel Adebayo', score: '45', grade: 'D', tone: 'bg-warning-light text-warning' },
              ].map((row) => (
                <div key={row.name} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 text-xs">
                  <span className="font-medium text-text-primary">{row.name}</span>
                  <span className="w-12 rounded-lg border border-border-strong/70 bg-background px-2 py-1 text-center font-mono font-semibold text-text-primary">
                    {row.score}
                  </span>
                  <span className={`w-8 rounded-lg px-2 py-1 text-center text-[11px] font-bold ${row.tone}`}>
                    {row.grade}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-border px-5 py-3 text-[11px]">
            <span className="text-text-muted">Mode: Letter grades</span>
            <span className="flex items-center gap-1.5 font-semibold text-success">
              <Check className="h-3.5 w-3.5" /> All changes saved
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 'attendance',
      title: 'Attendance',
      icon: <ClipboardCheck className="h-4 w-4" />,
      tagline: 'The daily register, minus the paperwork',
      description:
        'Teachers mark a class in seconds. Leaders see who is present, late, or absent across the school, with term totals ready for reports.',
      points: [
        'Class registers linked to each teacher’s assignments',
        'Present, absent, late and excused in one tap',
        'Automatic attendance totals for report cards',
        'Trend charts by class, term and month',
      ],
      preview: (
        <div className={previewCard}>
          <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
              <ClipboardCheck className="h-4 w-4 text-primary" /> Daily register
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-[10px] font-medium text-text-secondary">
              <CalendarDays className="h-3 w-3" /> Today
            </span>
          </div>
          <div className="flex-1 space-y-3 p-5">
            {[
              { name: 'Alice Johnson', form: 'Primary 3A', marks: ['P', 'A', 'L'], active: 0 },
              { name: 'Ifeanyi Okafor', form: 'Primary 3A', marks: ['P', 'A', 'L'], active: 2 },
              { name: 'Chioma Adebayo', form: 'Primary 3A', marks: ['P', 'A', 'L'], active: 1 },
            ].map((row) => (
              <div key={row.name} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-text-primary">{row.name}</p>
                  <p className="text-[10px] text-text-muted">{row.form}</p>
                </div>
                <div className="flex gap-1">
                  {row.marks.map((mark, i) => (
                    <span
                      key={mark}
                      className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-bold ${
                        i === row.active
                          ? i === 0
                            ? 'bg-success text-on-primary'
                            : i === 1
                              ? 'bg-danger text-on-primary'
                              : 'bg-warning text-on-primary'
                          : 'bg-background text-text-muted'
                      }`}
                    >
                      {mark}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mx-5 mb-5 rounded-xl bg-primary-light px-3 py-2.5 text-center text-[11px] font-semibold text-primary">
            92% present today across Primary 3A
          </div>
        </div>
      ),
    },
    {
      id: 'finance',
      title: 'Finance',
      icon: <Banknote className="h-4 w-4" />,
      tagline: 'Fee billing without the spreadsheets',
      description:
        'Create fee structures for the whole school or one class, generate invoices in bulk, and record full or partial payments as they arrive.',
      points: [
        'Fee structures by term, class or whole school',
        'Bulk invoice generation with duplicate protection',
        'Partial and full payment tracking',
        'Outstanding balance reports and overdue alerts',
      ],
      preview: (
        <div className={previewCard}>
          <div className="flex items-center justify-between border-b border-border bg-background/60 px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-text-primary">
              <Banknote className="h-4 w-4 text-primary" /> Fee ledger
            </div>
            <span className="rounded-full bg-danger-light px-2.5 py-1 text-[10px] font-semibold text-danger">
              Part paid
            </span>
          </div>
          <div className="flex-1 space-y-4 p-5">
            <div className="rounded-xl border border-border bg-background/50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-text-primary">Tuition &amp; library fee</span>
                <span className="font-mono text-xs font-semibold text-text-primary">₦ 55,000.00</span>
              </div>
              <p className="mt-1 text-[10px] text-text-muted">Alice Johnson · Primary 3A</p>
            </div>
            <div className="space-y-2 text-[11px]">
              <div className="flex justify-between text-text-secondary">
                <span>Total invoiced</span>
                <span className="font-mono">₦ 55,000.00</span>
              </div>
              <div className="flex justify-between text-text-secondary">
                <span>Total collected</span>
                <span className="font-mono text-success">₦ 30,000.00</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-semibold text-text-primary">
                <span>Balance due</span>
                <span className="font-mono text-danger">₦ 25,000.00</span>
              </div>
            </div>
          </div>
          <div className="mx-5 mb-5 rounded-xl bg-primary px-3 py-2.5 text-center text-[11px] font-semibold text-on-primary">
            Record a payment
          </div>
        </div>
      ),
    },
  ];

  const currentTab = featuresTabs.find((tab) => tab.id === activeTab) ?? featuresTabs[0];

  return (
    <div className="min-h-screen overflow-x-hidden bg-background font-sans text-text-primary selection:bg-primary/20">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-primary"
      >
        Skip to content
      </a>

      {/* Navigation */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="EDUControl home">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display text-[24px] font-semibold leading-none tracking-tight text-text-primary">
              EDU<span className="text-primary">Control</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-8 text-sm font-medium text-text-secondary md:flex">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="transition-colors hover:text-primary">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-1 md:flex">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition-colors hover:border-border-strong hover:bg-background hover:text-text-primary"
              title={`Switch to ${mounted && theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label="Toggle color theme"
            >
              {mounted && theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/portal"
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-text-secondary transition-colors hover:bg-ink/5 hover:text-text-primary"
            >
              Find portal
            </Link>
            <Link
              href="/auth/login"
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-text-secondary transition-colors hover:bg-ink/5 hover:text-text-primary"
            >
              Sign in
            </Link>
            <Link
              href="/onboarding"
              className="group ml-2 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition-all hover:bg-primary-dark active:scale-[0.98]"
            >
              Get started
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <button
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="rounded-xl border border-border bg-surface p-2.5 text-text-primary md:hidden"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-menu" className="border-t border-border bg-background px-5 py-4 shadow-lg md:hidden">
            <div className="mb-3 flex justify-end">
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition-colors hover:border-border-strong hover:bg-background hover:text-text-primary"
                title={`Switch to ${mounted && theme === 'dark' ? 'light' : 'dark'} mode`}
                aria-label="Toggle color theme"
              >
                {mounted && theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
            <nav aria-label="Mobile" className="flex flex-col gap-1 text-sm font-medium text-text-secondary">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 hover:bg-ink/5"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-4">
              <Link
                href="/portal"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-center text-sm font-semibold text-text-primary"
              >
                Find portal
              </Link>
              <Link
                href="/onboarding"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl bg-primary px-4 py-2.5 text-center text-sm font-semibold text-on-primary"
              >
                Get started
              </Link>
              <Link
                href="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="col-span-2 rounded-xl px-4 py-2.5 text-center text-sm font-semibold text-text-secondary hover:bg-ink/5"
              >
                Sign in to your school
              </Link>
            </div>
          </div>
        )}
      </header>

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden pb-20 pt-32 sm:pt-40">
          <div className="pointer-events-none absolute inset-0 bg-grid-dark bg-grid [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
          <div className="pointer-events-none absolute -right-48 top-0 h-[520px] w-[520px] rounded-full bg-accent/[0.07] blur-3xl" />
          <div className="pointer-events-none absolute -left-56 top-64 h-[420px] w-[420px] rounded-full bg-primary/[0.08] blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12">
            <div className="text-center lg:col-span-7 lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary-light/80 px-3.5 py-1.5 text-xs font-semibold text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                School management for primary and secondary schools
              </div>

              <h1 className="mt-6 text-balance font-display text-[38px] font-semibold leading-[1.06] tracking-[-0.025em] text-text-primary sm:text-[56px] lg:text-[64px]">
                Run your school with
                <span className="block italic text-primary">clarity and control.</span>
              </h1>

              <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg lg:mx-0">
                EDUControl brings student records, attendance, grades, report cards, and fees into one
                secure workspace. Less paperwork for teachers. A clear view for school leaders.
              </p>

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Link
                  href="/onboarding"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-on-primary shadow-lg shadow-primary/15 transition-all hover:bg-primary-dark active:scale-[0.98]"
                >
                  Set up your school
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/portal"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-6 py-3.5 text-sm font-semibold text-text-primary shadow-xs transition-all hover:border-primary/40 hover:bg-primary-light/40"
                >
                  Find your portal
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-text-secondary lg:justify-start">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-primary" /> Free to set up
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-primary" /> Ready in minutes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-primary" /> Your own school subdomain
                </span>
              </div>

              <div className="mt-10 grid max-w-xl grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-surface/80 px-2 py-4 text-center shadow-xs backdrop-blur-sm lg:mx-0">
                <div className="px-3">
                  <div className="font-display text-2xl font-semibold text-text-primary">4</div>
                  <div className="mt-0.5 text-[11px] font-medium text-text-muted">Core modules</div>
                </div>
                <div className="px-3">
                  <div className="font-display text-2xl font-semibold text-text-primary">100%</div>
                  <div className="mt-0.5 text-[11px] font-medium text-text-muted">Tenant isolation</div>
                </div>
                <div className="px-3">
                  <div className="font-display text-2xl font-semibold text-text-primary">A4</div>
                  <div className="mt-0.5 text-[11px] font-medium text-text-muted">Print-ready reports</div>
                </div>
              </div>
            </div>

            {/* Dashboard preview */}
            <div className="relative lg:col-span-5">
              <div className="pointer-events-none absolute -inset-4 rounded-[32px] bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10" />
              <div className="relative overflow-hidden rounded-3xl border border-ink/10 bg-surface p-2 shadow-xl">
                <div className="overflow-hidden rounded-[20px] border border-border bg-background">
                  <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-accent/70" />
                      <span className="h-2.5 w-2.5 rounded-full bg-warning/60" />
                      <span className="h-2.5 w-2.5 rounded-full bg-success/60" />
                    </div>
                    <span className="rounded-full bg-background px-2.5 py-1 font-mono text-[9px] font-medium text-text-muted">
                      brightfuture.localhost
                    </span>
                  </div>

                  <div className="space-y-3 p-4 sm:p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted">Friday, 12 June</p>
                        <p className="font-display text-xl font-semibold text-text-primary">Good morning, Amina</p>
                      </div>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-on-primary">
                        AB
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-xl border border-border bg-surface p-3">
                        <Users className="h-3.5 w-3.5 text-primary" />
                        <p className="mt-2 font-mono text-lg font-semibold leading-none text-text-primary">842</p>
                        <p className="mt-1 text-[9px] text-text-muted">Students</p>
                      </div>
                      <div className="rounded-xl border border-border bg-surface p-3">
                        <ClipboardCheck className="h-3.5 w-3.5 text-success" />
                        <p className="mt-2 font-mono text-lg font-semibold leading-none text-text-primary">92%</p>
                        <p className="mt-1 text-[9px] text-text-muted">Present</p>
                      </div>
                      <div className="rounded-xl border border-border bg-surface p-3">
                        <Banknote className="h-3.5 w-3.5 text-accent" />
                        <p className="mt-2 font-mono text-lg font-semibold leading-none text-text-primary">₦4.8m</p>
                        <p className="mt-1 text-[9px] text-text-muted">Collected</p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-text-primary">
                          <BarChart3 className="h-3.5 w-3.5 text-primary" /> Attendance this week
                        </p>
                        <span className="rounded-full bg-success-light px-2 py-0.5 text-[9px] font-semibold text-success">
                          +3.2%
                        </span>
                      </div>
                      <div className="flex h-20 items-end gap-2">
                        {[64, 82, 58, 94, 76].map((height, i) => (
                          <div key={i} className="flex h-full flex-1 items-end">
                            <div
                              className={`w-full rounded-t-md ${i === 3 ? 'bg-primary' : 'bg-primary/20'}`}
                              style={{ height: `${height}%` }}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 flex justify-between font-mono text-[8px] text-text-muted">
                        <span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface p-4">
                      <div className="mb-2.5 flex items-center justify-between">
                        <p className="text-[11px] font-semibold text-text-primary">Next up</p>
                        <span className="text-[9px] font-medium text-text-muted">Timetable</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-primary-light/70 px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-on-primary">
                            <BookOpen className="h-3.5 w-3.5" />
                          </span>
                          <div>
                            <p className="text-[11px] font-semibold text-text-primary">Mathematics · JSS 1A</p>
                            <p className="text-[9px] text-text-muted">Room 12 · Mrs. Sarah Teacher</p>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] font-semibold text-primary">09:00</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-4 hidden items-center gap-2.5 rounded-2xl border border-border bg-surface px-3.5 py-3 shadow-lg sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-success-light text-success">
                  <Check className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-text-primary">Register complete</p>
                  <p className="text-[9px] text-text-muted">Primary 3A · 28 of 28 marked</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capability strip */}
        <section className="border-y border-border bg-surface/60">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-4 px-5 py-7 sm:px-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-text-muted">
              One workspace for every school role
            </span>
            {[
              { icon: ShieldCheck, label: 'Secure tenant isolation' },
              { icon: Layers, label: 'Primary, secondary & combined' },
              { icon: ScrollText, label: 'A4 PDF report cards' },
              { icon: FileText, label: 'Role-based access' },
            ].map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-2 text-xs font-semibold text-text-secondary">
                <Icon className="h-4 w-4 text-primary" /> {label}
              </span>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="relative scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Everything in one place</span>
              <h2 className="mt-3 text-balance font-display text-[36px] font-semibold leading-tight tracking-tight text-text-primary sm:text-[46px]">
                The daily work of school, made simple
              </h2>
              <p className="mt-4 text-base leading-relaxed text-text-secondary">
                Stop juggling paper registers, grade books, and fee spreadsheets. Each module is built for the people who use it every day.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Product modules"
              className="mx-auto mt-10 flex w-fit max-w-full flex-wrap justify-center gap-1 rounded-2xl border border-border bg-surface p-1.5 shadow-xs"
            >
              {featuresTabs.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                      selected
                        ? 'bg-primary text-on-primary shadow-sm'
                        : 'text-text-secondary hover:bg-background hover:text-text-primary'
                    }`}
                  >
                    {tab.icon}
                    {tab.title}
                  </button>
                );
              })}
            </div>

            <div
              id={`panel-${currentTab.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${currentTab.id}`}
              className="mt-6 grid grid-cols-1 items-center gap-8 rounded-2xl border border-border bg-surface p-6 shadow-md sm:p-9 lg:grid-cols-12 lg:gap-12 lg:p-12"
            >
              <div className="lg:col-span-6">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                  {currentTab.tagline}
                </span>
                <h3 className="mt-3 font-display text-[32px] font-semibold leading-tight tracking-tight text-text-primary sm:text-[38px]">
                  {currentTab.title}
                </h3>
                <p className="mt-3 text-base leading-relaxed text-text-secondary">{currentTab.description}</p>

                <ul className="mt-6 space-y-3">
                  {currentTab.points.map((point) => (
                    <li key={point} className="flex items-start gap-3 text-sm text-text-primary">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
                        <Check className="h-3 w-3" />
                      </span>
                      <span className="leading-relaxed">{point}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/onboarding"
                  className="group mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
                >
                  Explore with your own school
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>

              <div className="h-[330px] lg:col-span-6">{currentTab.preview}</div>
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="scroll-mt-24 border-y border-border bg-surface/60 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-4">
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">From day one</span>
                <h2 className="mt-3 font-display text-[36px] font-semibold leading-tight tracking-tight text-text-primary sm:text-[42px]">
                  Set up once. Run all term.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-text-secondary">
                  A guided six-step setup creates your school workspace, terms, grading rules, and first admin account.
                </p>
                <Link
                  href="/onboarding"
                  className="group mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-sm transition-all hover:bg-primary-dark active:scale-[0.98]"
                >
                  Start onboarding
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
                {[
                  {
                    step: '01',
                    title: 'Tell us about your school',
                    text: 'Add your school name, type, address, and contact email. Choose the currency you bill in.',
                  },
                  {
                    step: '02',
                    title: 'Set your terms and grading',
                    text: 'Define the academic year and term dates. Pick percentage or letter grades with your own boundaries.',
                  },
                  {
                    step: '03',
                    title: 'Invite staff and begin',
                    text: 'Create your admin account, sign in, and add classes, staff, and students from your dashboard.',
                  },
                ].map((item) => (
                  <div key={item.step} className="flex flex-col rounded-2xl border border-border bg-surface p-6 shadow-xs">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary-light font-mono text-xs font-semibold text-primary">
                      {item.step}
                    </span>
                    <h3 className="mt-4 font-display text-[22px] font-semibold leading-snug text-text-primary">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-text-secondary">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="scroll-mt-24 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-12 text-white sm:px-12 sm:py-16">
              <div className="pointer-events-none absolute inset-0 bg-grid-white bg-grid opacity-40" />
              <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-primary/20 blur-3xl" />

              <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-6">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
                    <Lock className="h-3.5 w-3.5" /> Built for school records
                  </span>
                  <h2 className="mt-5 text-balance font-display text-[36px] font-semibold leading-tight tracking-tight text-white sm:text-[44px]">
                    Every school&apos;s records stay its own.
                  </h2>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70">
                    Student files, grades, and fee records are sensitive. EDUControl isolates each school at the database level and checks access on the server for every request.
                  </p>
                </div>

                <div className="space-y-3 lg:col-span-6">
                  {[
                    {
                      icon: ShieldCheck,
                      title: 'Tenant-scoped by default',
                      text: 'The school ID comes from the signed-in session, never from the browser or request body.',
                    },
                    {
                      icon: Lock,
                      title: 'Role-based permissions',
                      text: 'Admins manage the whole school. Teachers only see their assigned classes and subjects.',
                    },
                    {
                      icon: ScrollText,
                      title: 'Records that hold up',
                      text: 'Attendance, grades, and payments are stored as records with clear ownership. Report cards are built from them on demand.',
                    },
                  ].map(({ icon: Icon, title, text }) => (
                    <div key={title} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-white">{title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-white/65">{text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faqs" className="scroll-mt-24 border-t border-border py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-4">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Common questions</span>
              <h2 className="mt-3 font-display text-[36px] font-semibold leading-tight tracking-tight text-text-primary sm:text-[42px]">
                Answers before you ask.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-text-secondary">
                Still unsure about something? Set up a free school workspace and test every module with your own data.
              </p>
            </div>

            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface lg:col-span-8">
              {faqs.map((faq, idx) => {
                const open = expandedFaq === idx;
                return (
                  <div key={faq.q}>
                    <h3>
                      <button
                        id={`faq-button-${idx}`}
                        type="button"
                        onClick={() => setExpandedFaq(open ? null : idx)}
                        aria-expanded={open}
                        aria-controls={`faq-panel-${idx}`}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-background/40 sm:px-6 sm:py-5"
                      >
                        <span className="text-sm font-semibold text-text-primary sm:text-base">{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-text-muted transition-transform ${open ? 'rotate-180 text-primary' : ''}`}
                        />
                      </button>
                    </h3>
                    {open && (
                      <div
                        id={`faq-panel-${idx}`}
                        role="region"
                        aria-labelledby={`faq-button-${idx}`}
                        className="px-5 pb-5 text-sm leading-relaxed text-text-secondary sm:px-6"
                      >
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-5 pb-20 sm:px-8 sm:pb-24">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-ink px-6 py-12 text-center sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute inset-0 bg-grid-white bg-grid opacity-30" />
            <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -right-16 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
                <Sparkles className="h-3.5 w-3.5" /> Start today
              </span>
              <h2 className="mt-5 text-balance font-display text-[36px] font-semibold leading-tight tracking-tight text-white sm:text-[46px]">
                Give your school a calmer term.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/70">
                Create your school workspace in minutes. No card needed, and you can add your team as soon as setup is done.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/onboarding"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-on-primary shadow-lg transition-all hover:bg-primary-dark active:scale-[0.98]"
                >
                  Set up your school
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/portal"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-white/10"
                >
                  Find your portal
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <Link href="/" className="inline-flex items-center gap-2.5" aria-label="EDUControl home">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary">
                  <GraduationCap className="h-4.5 w-4.5" />
                </span>
                <span className="font-display text-xl font-semibold tracking-tight text-text-primary">
                  EDU<span className="text-primary">Control</span>
                </span>
              </Link>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-text-secondary">
                A focused school management workspace for primary and secondary schools. Attendance, academics, report cards, and fees in one place.
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted">Product</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-text-secondary">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="transition-colors hover:text-primary">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted">Get started</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-text-secondary">
                <li>
                  <Link href="/onboarding" className="transition-colors hover:text-primary">
                    Create a school workspace
                  </Link>
                </li>
                <li>
                  <Link href="/portal" className="transition-colors hover:text-primary">
                    Find your school portal
                  </Link>
                </li>
                <li>
                  <Link href="/auth/login" className="transition-colors hover:text-primary">
                    Sign in to your account
                  </Link>
                </li>
                <li>
                  <Link href="/status" className="transition-colors hover:text-primary">
                    System status
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-text-muted sm:flex-row">
            <p>&copy; {new Date().getFullYear()} EDUControl. All rights reserved.</p>
            <p className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Built for primary and secondary schools
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
