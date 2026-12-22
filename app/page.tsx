'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  Users,
  BookOpen,
  GraduationCap,
  Banknote,
  ArrowRight,
  Check,
  Globe,
  Sparkles,
  ClipboardCheck,
  ShieldCheck,
  HelpCircle,
  TrendingUp,
  BarChart3,
  FileText,
  Lock,
} from 'lucide-react';

const ThreeBackground = dynamic(() => import('@/components/landing/ThreeBackground'), {
  ssr: false,
});

interface TabItem {
  id: string;
  title: string;
  icon: React.ReactNode;
  tagline: string;
  description: string;
  points: string[];
  color: string;
  preview: React.ReactNode;
}

export default function Home() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('students');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const featuresTabs: TabItem[] = [
    {
      id: 'students',
      title: 'Student Management',
      icon: <Users className="h-5 w-5" />,
      tagline: 'Complete Lifecycle Tracking',
      description: 'Streamline enrollments, withdrawals, and student profiles with legal precision and ease.',
      points: [
        'Detailed biographical, medical, and guardian contact ledgers',
        'Automatic form/class group sorting and status assignment',
        'Dynamic enrollment, graduation, and withdrawal pipelines',
        'Secure multi-guardian communication channels',
      ],
      color: 'from-blue-500 to-indigo-600',
      preview: (
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/60 rounded-xl p-5 shadow-2xl h-full flex flex-col justify-between font-mono text-[11px] text-slate-300">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800/60 mb-3">
              <span className="text-blue-400 font-bold flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-blue-400" /> Active Student Directory</span>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px]">Filter: Active</span>
            </div>
            <div className="space-y-2.5">
              <div className="bg-slate-800/40 p-2.5 border border-slate-800/60 rounded flex justify-between items-center hover:bg-slate-800/80 transition-colors">
                <div>
                  <div className="font-semibold text-slate-100 text-xs">Alice Johnson</div>
                  <div className="text-[10px] text-slate-400">Class: Primary 3A | ID: #STU-9402</div>
                </div>
                <div className="text-right">
                  <div className="text-emerald-400 font-semibold">Active</div>
                  <div className="text-[9px] text-slate-500">Enrolled Sept 2025</div>
                </div>
              </div>
              <div className="bg-slate-800/40 p-2.5 border border-slate-800/60 rounded flex justify-between items-center">
                <div>
                  <div className="font-semibold text-slate-100 text-xs">Ifeanyi Okafor</div>
                  <div className="text-[10px] text-slate-400">Class: Primary 2A | ID: #STU-3829</div>
                </div>
                <div className="text-right">
                  <div className="text-emerald-400 font-semibold">Active</div>
                  <div className="text-[9px] text-slate-500">Enrolled Sept 2025</div>
                </div>
              </div>
              <div className="bg-slate-800/40 p-2.5 border border-slate-800/60 rounded flex justify-between items-center opacity-65">
                <div>
                  <div className="font-semibold text-slate-100 text-xs">Lucas Martins</div>
                  <div className="text-[10px] text-slate-400">Class: JSS 1A | ID: #STU-0284</div>
                </div>
                <div className="text-right">
                  <span className="text-rose-400 font-semibold">Withdrawn</span>
                  <div className="text-[9px] text-slate-500">Archived Apr 2026</div>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800/60 flex justify-between items-center text-[10px] text-slate-400 mt-4">
            <span>Page 1 of 42 (840 Students)</span>
            <div className="flex gap-1.5">
              <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-800 cursor-pointer hover:bg-slate-700">Prev</span>
              <span className="px-1.5 py-0.5 bg-blue-600 text-white rounded cursor-pointer">Next</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'academics',
      title: 'Academics & Grading',
      icon: <BookOpen className="h-5 w-5" />,
      tagline: 'Continuous Assessment Excellence',
      description: 'Centralize school subjects, weekly timetable slots, continuous assessment, and term reports.',
      points: [
        'Flexible term structure & configurable multi-term calendars',
        'Automatic letter-grade mapping from custom boundaries',
        'Weekly timetable calendars with collision conflict protection',
        'One-click student bulk grading sheets',
      ],
      color: 'from-indigo-500 to-purple-600',
      preview: (
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/60 rounded-xl p-5 shadow-2xl h-full flex flex-col justify-between font-mono text-[11px] text-slate-300">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800/60 mb-3">
              <span className="text-purple-400 font-bold flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" /> Grade Entry Portal</span>
              <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full text-[10px]">JSS 1A &bull; Mathematics</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-200">1. Alice Johnson</span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Score:</span>
                  <input type="text" readOnly value="88" className="w-8 bg-slate-800 text-center border border-slate-700 text-white font-bold rounded px-1 text-[10px]" />
                  <span className="text-emerald-400 font-semibold">[ A ]</span>
                </div>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-200">2. Ifeanyi Okafor</span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Score:</span>
                  <input type="text" readOnly value="62" className="w-8 bg-slate-800 text-center border border-slate-700 text-white font-bold rounded px-1 text-[10px]" />
                  <span className="text-amber-400 font-semibold">[ B ]</span>
                </div>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-800/60">
                <span className="text-slate-200">3. Daniel Adebayo</span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Score:</span>
                  <input type="text" readOnly value="45" className="w-8 bg-slate-800 text-center border border-slate-700 text-white font-bold rounded px-1 text-[10px]" />
                  <span className="text-orange-400 font-semibold">[ D ]</span>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/60 mt-4 flex justify-between items-center text-[10px]">
            <span className="text-purple-400">Mode: LETTER GRADES</span>
            <span className="text-slate-500">Graded by: Sarah Teacher</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1"><Check className="h-3 w-3" /> Saved</span>
          </div>
        </div>
      ),
    },
    {
      id: 'attendance',
      title: 'Real-time Attendance',
      icon: <ClipboardCheck className="h-5 w-5" />,
      tagline: 'Simple, Fast Daily Registers',
      description: 'Empower form teachers to register student attendance daily, tracking dynamic statuses with zero delays.',
      points: [
        'Register sheets mapped automatically to assigned classes',
        'Intuitive Present / Absent / Late / Excused actions',
        'Automatic attendance percentages for report cards',
        'Interactive, cross-term analytics for school principals',
      ],
      color: 'from-emerald-500 to-teal-600',
      preview: (
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/60 rounded-xl p-5 shadow-2xl h-full flex flex-col justify-between font-mono text-[11px] text-slate-300">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800/60 mb-3">
              <span className="text-emerald-400 font-bold flex items-center gap-1.5"><ClipboardCheck className="h-3.5 w-3.5" /> Daily Register</span>
              <span className="text-slate-400 text-[10px]">June 02, 2026</span>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-slate-100 text-[11px] font-semibold">Alice Johnson</div>
                  <div className="text-[9px] text-slate-500">Form: Primary 3A</div>
                </div>
                <div className="flex gap-1">
                  <span className="px-2 py-1 bg-emerald-500 text-white rounded text-[9px] font-bold">P</span>
                  <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-[9px]">A</span>
                  <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-[9px]">L</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-slate-100 text-[11px] font-semibold">Ifeanyi Okafor</div>
                  <div className="text-[9px] text-slate-500">Form: Primary 3A</div>
                </div>
                <div className="flex gap-1">
                  <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-[9px]">P</span>
                  <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-[9px]">A</span>
                  <span className="px-2 py-1 bg-amber-500 text-white rounded text-[9px] font-bold">L</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-slate-100 text-[11px] font-semibold">Chioma Adebayo</div>
                  <div className="text-[9px] text-slate-500">Form: Primary 3A</div>
                </div>
                <div className="flex gap-1">
                  <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-[9px]">P</span>
                  <span className="px-2 py-1 bg-rose-500 text-white rounded text-[9px] font-bold">A</span>
                  <span className="px-2 py-1 bg-slate-800 text-slate-400 rounded text-[9px]">L</span>
                </div>
              </div>
            </div>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] p-2 rounded-lg text-center font-bold mt-4">
            Class Stats: 92% Present Today
          </div>
        </div>
      ),
    },
    {
      id: 'finance',
      title: 'School Finances',
      icon: <Banknote className="h-5 w-5" />,
      tagline: 'Automated Invoice Generation',
      description: 'Establish customizable fee structures school-wide or per class, tracking collections with robust payment ledgers.',
      points: [
        'Automated term-start invoice generation per student',
        'Custom fee items (Tuition, Sports, Science Labs, Music)',
        'Comprehensive partial payment tracking and auto-updating states',
        'Detailed balance dashboards and outstanding collection reporting',
      ],
      color: 'from-amber-500 to-orange-600',
      preview: (
        <div className="bg-slate-900/60 backdrop-blur-md border border-slate-800/60 rounded-xl p-5 shadow-2xl h-full flex flex-col justify-between font-mono text-[11px] text-slate-300">
          <div className="font-mono text-[11px]">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800/60 mb-3">
              <span className="text-amber-400 font-bold flex items-center gap-1.5"><Banknote className="h-3.5 w-3.5" /> Billing Ledger</span>
              <span className="bg-rose-500/15 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full text-[10px]">Unpaid Balance</span>
            </div>
            <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800/60 mb-3">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-100">
                <span>Tuition &amp; Library Fee</span>
                <span className="text-amber-400">GBP 5,500.00</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1">Student: Alice Johnson (Primary 3A)</div>
            </div>
            <div className="space-y-1.5 text-[10px] text-slate-400">
              <div className="flex justify-between">
                <span>Total Invoiced:</span>
                <span>GBP 5,500.00</span>
              </div>
              <div className="flex justify-between">
                <span>Total Collected:</span>
                <span className="text-slate-200">GBP 3,000.00</span>
              </div>
              <div className="flex justify-between border-t border-slate-800/60 pt-1.5 font-bold">
                <span>Remaining Balance:</span>
                <span className="text-rose-400">GBP 2,500.00</span>
              </div>
            </div>
          </div>
          <button className="w-full bg-amber-500 text-slate-950 font-bold rounded-lg py-2 mt-4 text-[10.5px] hover:bg-amber-400 transition-colors text-center shadow-lg font-mono">
            + Record Partial Payment
          </button>
        </div>
      ),
    },
  ];

  const faqs = [
    {
      q: 'How does multi-tenant data isolation work?',
      a: 'EduCore enforces strict multi-tenant database isolation. Every query is scoped against a unique, server-validated schoolId. Credentials, courses, and fees of other schools can never intersect or cross-contaminate under any circumstances.',
    },
    {
      q: 'Can we configure unique grading criteria?',
      a: 'Absolutely. During onboarding or via the Admin settings panel, each school configures their custom grading scheme. Store scores numerically, and EduCore dynamically evaluates and renders corresponding letter grades based on your exact boundaries.',
    },
    {
      q: 'How does school portal access work?',
      a: 'Every school gets an isolated subdomain (e.g. greenfield.yourdomain.com). Staff and administrators simply navigate to their own URL to access their distinct, branded school management interface.',
    },
    {
      q: 'Are report cards ready for official use?',
      a: 'Yes. EduCore generates professionally styled, legally compliant A4 PDF report cards aggregating student details, term assessments, letter-mapped grades, class teacher signatures, and attendance totals, ready for bulk download.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 selection:bg-indigo-600 selection:text-white font-sans overflow-x-hidden relative">
      <ThreeBackground />

      {/* Navigation Bar */}
      <header className="fixed top-0 left-0 w-full z-50 bg-[#030712]/70 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-bold text-base">
              EC
            </div>
            <span className="font-display text-xl font-bold tracking-tight">
              <span className="text-white">Edu</span>
              <span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">Core</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#solutions" className="hover:text-white transition-colors">Solutions</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#faqs" className="hover:text-white transition-colors">FAQs</a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/portal')}
              className="px-4 py-1.5 rounded-lg border border-white/10 text-slate-300 text-sm font-medium hover:bg-white/5 hover:text-white transition-all"
            >
              Find Portal
            </button>
            <button
              onClick={() => router.push('/onboarding')}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500 active:scale-95 transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-1.5"
            >
              Start Free Trial <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 max-w-7xl mx-auto relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-indigo-400">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" /> Built for Primary &amp; Secondary Academies
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white">
              The All-in-One <br />
              <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
                Operating System
              </span> <br />
              for Modern Academies.
            </h1>
            <p className="text-slate-400 text-base md:text-lg max-w-xl mx-auto lg:mx-0 font-normal leading-relaxed">
              Automate report cards, simplify tuition billing, and unify parent-teacher communications&mdash;all in one place.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-2">
              <button
                onClick={() => router.push('/onboarding')}
                className="px-6 py-3 rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-sm transition-all shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-2"
              >
                Start 14-Day Free Trial <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#demo"
                className="px-6 py-3 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 text-white font-medium text-sm transition-all hover:bg-white/10 flex items-center justify-center gap-2"
              >
                Schedule Demo
              </a>
            </div>

            <p className="text-[11px] text-slate-500 flex items-center gap-4 justify-center lg:justify-start pt-1">
              <span className="flex items-center gap-1"><Check className="h-3 w-3 text-emerald-400" /> No credit card required</span>
              <span className="flex items-center gap-1"><Check className="h-3 w-3 text-emerald-400" /> Setup in under 5 minutes</span>
            </p>

            {/* Social Proof Carousel */}
            <div className="pt-8 space-y-3">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Trusted by 50+ leading academies globally</p>
              <div className="flex items-center gap-6 opacity-40">
                {['Greenfield Academy', 'Summit College', 'Oakridge School', 'Brighton Prep', 'Westminster Hall'].map((name) => (
                  <div key={name} className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/5 bg-white/[0.02]">
                    <div className="h-6 w-6 rounded-full bg-gradient-to-br from-indigo-500/30 to-cyan-500/30 flex items-center justify-center">
                      <GraduationCap className="h-3 w-3 text-indigo-300" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-300 whitespace-nowrap">{name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-8 border-t border-white/5 max-w-2xl mx-auto lg:mx-0">
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white font-mono">99.9%</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">Uptime Guaranteed</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white font-mono">10+ Hrs</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">Saved Per Teacher/Wk</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white font-mono">1-Click</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">Report Card Generation</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white font-mono">GDPR</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">Compliant &amp; Auditable</div>
              </div>
            </div>
          </div>

          {/* Dashboard Preview Widget */}
          <div className="lg:col-span-5 relative">
            {/* Radial ambient glow */}
            <div className="absolute -inset-10 bg-indigo-500/10 blur-3xl rounded-full pointer-events-none" />
            <div className="absolute -inset-6 bg-cyan-500/5 blur-3xl rounded-full pointer-events-none" />

            <div className="relative bg-[#0f172a]/60 backdrop-blur-md border border-white/5 rounded-2xl p-6 shadow-2xl space-y-6">
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center text-white font-bold">EC</div>
                  <div>
                    <div className="text-xs font-bold text-white uppercase tracking-wider">Academic Dashboard</div>
                    <div className="text-[10px] text-slate-500">Live school metrics overview</div>
                  </div>
                </div>
                <div className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">SYSTEM ACTIVE</div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#030712]/60 p-4 rounded-xl border border-white/5 space-y-1 hover:border-indigo-500/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <Users className="h-4 w-4 text-indigo-400" />
                    <TrendingUp className="h-3 w-3 text-emerald-400" />
                  </div>
                  <div className="text-xl font-bold text-white">842</div>
                  <div className="text-[10px] text-slate-500 font-medium">Total Students Enrolled</div>
                </div>
                <div className="bg-[#030712]/60 p-4 rounded-xl border border-white/5 space-y-1 hover:border-cyan-500/30 transition-colors">
                  <div className="flex items-center justify-between">
                    <Banknote className="h-4 w-4 text-cyan-400" />
                    <TrendingUp className="h-3 w-3 text-emerald-400" />
                  </div>
                  <div className="text-xl font-bold text-white">&pound;12.4k</div>
                  <div className="text-[10px] text-slate-500 font-medium">Total Revenue (Term 2)</div>
                </div>
              </div>

              <div className="bg-[#030712]/60 p-5 rounded-xl border border-white/5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-bold text-slate-300 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-indigo-400" /> Weekly Attendance Metrics
                  </div>
                  <div className="flex gap-1">
                    <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                    <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse delay-75" />
                    <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse delay-150" />
                  </div>
                </div>
                <div className="flex items-end justify-between h-20 gap-2 px-1">
                  <div className="w-full bg-slate-800/60 rounded-t h-[60%] hover:bg-indigo-600 transition-all duration-300" />
                  <div className="w-full bg-slate-800/60 rounded-t h-[85%] hover:bg-indigo-600 transition-all duration-300" />
                  <div className="w-full bg-slate-800/60 rounded-t h-[45%] hover:bg-indigo-600 transition-all duration-300" />
                  <div className="w-full bg-indigo-600 rounded-t h-[95%]" />
                  <div className="w-full bg-slate-800/60 rounded-t h-[70%] hover:bg-indigo-600 transition-all duration-300" />
                </div>
                <div className="flex justify-between text-[9px] text-slate-600 font-mono pt-1">
                  <span>MON</span>
                  <span>TUE</span>
                  <span>WED</span>
                  <span className="text-indigo-500 font-bold">THU</span>
                  <span>FRI</span>
                </div>
              </div>

              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-between group cursor-pointer hover:bg-indigo-500/15 transition-all" onClick={() => router.push('/onboarding')}>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" />
                  <span className="text-[11px] font-bold text-indigo-400">Launch your school instance now</span>
                </div>
                <ArrowRight className="h-4 w-4 text-indigo-400 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Feature Pillar Interactive Tabs */}
      <section id="features" className="py-24 bg-white/[0.02] border-y border-white/5 relative">
        <div className="max-w-7xl mx-auto px-6 space-y-12">

          <div className="text-center max-w-xl mx-auto space-y-4">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              Complete School Management Suite
            </h2>
            <p className="text-slate-400 text-sm md:text-base leading-relaxed">
              Every crucial module designed specifically under tenant boundaries, giving teachers and administrators isolated sovereign software control.
            </p>
          </div>

          {/* Interactive tab headers */}
          <div className="flex flex-wrap justify-center gap-2 md:gap-3">
            {featuresTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-all ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                    : 'bg-white/5 text-slate-400 border border-white/5 hover:bg-white/10 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.title}</span>
              </button>
            ))}
          </div>

          {/* Tab Viewer panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#0f172a]/40 backdrop-blur-md border border-white/5 rounded-2xl p-6 md:p-10 shadow-2xl">

            <div className="lg:col-span-6 space-y-5">
              <span className="text-indigo-400 text-xs uppercase tracking-widest font-extrabold">
                {featuresTabs.find((t) => t.id === activeTab)?.tagline}
              </span>
              <h3 className="text-2xl md:text-3xl font-extrabold text-white leading-tight">
                {featuresTabs.find((t) => t.id === activeTab)?.title}
              </h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                {featuresTabs.find((t) => t.id === activeTab)?.description}
              </p>

              <div className="space-y-3 pt-3">
                {featuresTabs.find((t) => t.id === activeTab)?.points.map((pt, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs text-slate-300">
                    <span className="h-4.5 w-4.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5 font-bold">✓</span>
                    <span className="leading-relaxed">{pt}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 h-64 md:h-72">
              {featuresTabs.find((t) => t.id === activeTab)?.preview}
            </div>

          </div>

        </div>
      </section>

      {/* Trust Badges */}
      <section className="py-16 bg-[#030712]/60 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-6">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Engineered For Security and Compliance</p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12 opacity-60">
            <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs font-mono tracking-wider"><ShieldCheck className="h-4 w-4 text-emerald-400" /> GDPR COMPLIANT</div>
            <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs font-mono tracking-wider"><Lock className="h-4 w-4 text-indigo-400" /> 100% TENANT ISOLATION</div>
            <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs font-mono tracking-wider"><Globe className="h-4 w-4 text-cyan-400" /> SUBDOMAIN ROUTING</div>
            <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs font-mono tracking-wider"><FileText className="h-4 w-4 text-purple-400" /> A4 PDF REPORTS</div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faqs" className="py-24 bg-white/[0.01] border-t border-white/5 relative">
        <div className="max-w-4xl mx-auto px-6 space-y-12">

          <div className="text-center space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight text-white flex items-center justify-center gap-2">
              <HelpCircle className="h-7 w-7 text-indigo-500" /> Frequently Asked Questions
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed max-w-md mx-auto">
              Got questions about data compliance, report cards, or getting started? We have answers.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-[#0f172a]/40 backdrop-blur-md border border-white/5 rounded-xl overflow-hidden transition-all duration-200"
              >
                <button
                  onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left font-bold text-sm text-slate-200 hover:text-white hover:bg-white/[0.02] transition-colors focus:outline-none"
                >
                  <span>{faq.q}</span>
                  <span className={`text-slate-500 transition-transform duration-200 font-mono text-base ${expandedFaq === idx ? 'rotate-95 text-indigo-400' : ''}`}>
                    {expandedFaq === idx ? '−' : '+'}
                  </span>
                </button>
                {expandedFaq === idx && (
                  <div className="p-5 pt-0 text-xs text-slate-400 border-t border-white/5 leading-relaxed font-sans">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* CTA Onboarding Section */}
      <section id="pricing" className="py-20 max-w-7xl mx-auto px-6">
        <div className="relative rounded-2xl bg-gradient-to-r from-indigo-900/30 via-[#0f172a]/40 to-cyan-900/20 border border-indigo-500/10 p-8 md:p-12 text-center space-y-6 shadow-2xl overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-600/5 rounded-full filter blur-[80px] pointer-events-none" />

          <div className="max-w-xl mx-auto space-y-4">
            <span className="text-indigo-400 text-xs uppercase tracking-widest font-extrabold">Get Started Today</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">
              Ready to Transform Your Academy?
            </h2>
            <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
              Launch a fully configured school instance in minutes. Set up terms, grading, and billing with zero technical knowledge required.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
            <button
              onClick={() => router.push('/onboarding')}
              className="px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-xl shadow-indigo-600/10 active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              Start Free Trial <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <a
              href="/portal"
              className="px-6 py-3 rounded-lg bg-white/5 border border-white/10 hover:border-white/20 text-slate-300 font-medium text-sm transition-all hover:text-white flex items-center justify-center gap-1.5"
            >
              Find Your Portal
            </a>
          </div>

          <p className="text-[11px] text-slate-500 flex items-center gap-4 justify-center pt-1">
            <span className="flex items-center gap-1"><Check className="h-3 w-3 text-emerald-400" /> No credit card required</span>
            <span className="flex items-center gap-1"><Check className="h-3 w-3 text-emerald-400" /> Cancel anytime</span>
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#030712] py-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8">

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center text-white font-bold text-xs">EC</div>
              <span className="font-display font-bold text-md text-white">EduCore</span>
            </div>
            <p className="leading-relaxed text-[11px]">
              The all-in-one school management platform built for primary &amp; secondary academies. Automate admin, streamline billing, and keep every record compliant.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-300 mb-3 uppercase tracking-wider text-[10px]">Product</h4>
            <ul className="space-y-2 text-[11px]">
              <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
              <li><a href="/portal" className="hover:text-white transition-colors">Portal Access</a></li>
              <li><a href="#faqs" className="hover:text-white transition-colors">FAQs</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-300 mb-3 uppercase tracking-wider text-[10px]">Compliance</h4>
            <ul className="space-y-2 text-[11px]">
              <li>GDPR Data Scoping</li>
              <li>100% Tenant Isolation</li>
              <li>Auditable Records</li>
              <li>Secure Subdomain Routing</li>
            </ul>
          </div>

        </div>

        <div className="max-w-7xl mx-auto px-6 pt-8 mt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>&copy; {new Date().getFullYear()} EduCore Inc. All rights reserved.</p>
          <div className="flex gap-4 font-mono text-[10px] text-slate-600">
            <span>Status: Operational</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
