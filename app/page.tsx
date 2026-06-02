'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  BookOpen, 
  GraduationCap, 
  Banknote, 
  ArrowRight, 
  Check, 
  Globe, 
  Search,
  Sparkles,
  ClipboardCheck,
  ChevronRight,
  ShieldCheck,
  Zap,
  HelpCircle
} from 'lucide-react';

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
  
  // States
  const [subdomainInput, setSubdomainInput] = useState('');
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugStatus, setSlugStatus] = useState<'idle' | 'found' | 'not-found' | 'error'>('idle');
  const [activeTab, setActiveTab] = useState('students');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  // Auto-fill subdomain suggestions for local dev convenience
  const handlePresetSlug = (slug: string) => {
    setSubdomainInput(slug);
  };

  // Debounced/Triggered subdomain validator
  useEffect(() => {
    if (!subdomainInput.trim()) {
      setSlugStatus('idle');
      return;
    }
    
    // Alphanumeric and dashes only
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
          // If available is true, school does not exist (not registered).
          // If available is false, school exists (found!).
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

  // Handle subdomain portal navigation
  const handleLaunchPortal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subdomainInput.trim() || slugStatus !== 'found') return;
    
    const slug = subdomainInput.toLowerCase().trim();
    // Redirect to subdomain
    if (typeof window !== 'undefined') {
      const host = window.location.host; // e.g. "localhost:3000" or "educore.com"
      const protocol = window.location.protocol; // "http:" or "https:"
      
      // If we are already on a subdomain or base domain, let's form the destination URL
      // In local dev: greenfield.localhost:3000
      let baseDomain = host;
      if (host.includes('localhost')) {
        // Strip existing subdomains if any
        const parts = host.split('.');
        if (parts.length > 2) {
          baseDomain = parts.slice(-2).join('.'); // takes "localhost:3000"
        }
      } else {
        const parts = host.split('.');
        if (parts.length > 2) {
          baseDomain = parts.slice(-2).join('.');
        }
      }

      window.location.href = `${protocol}//${slug}.${baseDomain}/auth/login`;
    }
  };

  // Dynamic Content Tabs
  const featuresTabs: TabItem[] = [
    {
      id: 'students',
      title: 'Student Management',
      icon: <Users className="h-5 w-5" />,
      tagline: 'Complete Lifecycle Tracking',
      description: 'Streamline enrollments, withdraws, and student profiles with legal precision and ease.',
      points: [
        'Detailed biographical, medical, and guardian contact ledgers',
        'Automatic form/class group sorting and status assignment',
        'Dynamic enrollment, graduation, and withdrawal pipelines',
        'Secure multi-guardian communication channels'
      ],
      color: 'from-blue-500 to-indigo-600',
      preview: (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl h-full flex flex-col justify-between font-mono text-[11px] text-slate-300">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-3">
              <span className="text-blue-400 font-bold flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-blue-400" /> Active Student Directory</span>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px]">Filter: Active</span>
            </div>
            <div className="space-y-2.5">
              <div className="bg-slate-800/40 p-2.5 border border-slate-800 rounded flex justify-between items-center hover:bg-slate-800/80 transition-colors">
                <div>
                  <div className="font-semibold text-slate-100 text-xs">Alice Johnson</div>
                  <div className="text-[10px] text-slate-400">Class: Primary 3A | ID: #STU-9402</div>
                </div>
                <div className="text-right">
                  <div className="text-emerald-400 font-semibold">Active</div>
                  <div className="text-[9px] text-slate-500">Enrolled Sept 2025</div>
                </div>
              </div>
              <div className="bg-slate-800/40 p-2.5 border border-slate-800 rounded flex justify-between items-center">
                <div>
                  <div className="font-semibold text-slate-100 text-xs">Ifeanyi Okafor</div>
                  <div className="text-[10px] text-slate-400">Class: Primary 2A | ID: #STU-3829</div>
                </div>
                <div className="text-right">
                  <div className="text-emerald-400 font-semibold">Active</div>
                  <div className="text-[9px] text-slate-500">Enrolled Sept 2025</div>
                </div>
              </div>
              <div className="bg-slate-800/40 p-2.5 border border-slate-800 rounded flex justify-between items-center opacity-65">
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
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex justify-between items-center text-[10px] text-slate-400 mt-4">
            <span>Page 1 of 42 (840 Students)</span>
            <div className="flex gap-1.5">
              <span className="px-1.5 py-0.5 bg-slate-850 rounded border border-slate-850 cursor-pointer hover:bg-slate-800">Prev</span>
              <span className="px-1.5 py-0.5 bg-blue-600 text-white rounded cursor-pointer">Next</span>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'academics',
      title: 'Academics & Grading',
      icon: <BookOpen className="h-5 w-5" />,
      tagline: 'Continuous Assessment Excellence',
      description: 'Centralize school subjects, weekly timetable slots, continuous assessment, and term reports.',
      points: [
        'Flexible term structure & configurable multi-term calendars',
        'Automatic letter-grade mapping from custom HSL boundaries',
        'Weekly timetable calendars with collision conflict protection',
        'One-click student bulk grading sheets'
      ],
      color: 'from-indigo-500 to-purple-600',
      preview: (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl h-full flex flex-col justify-between font-mono text-[11px] text-slate-300">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-3">
              <span className="text-purple-400 font-bold flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5" /> Grade Entry Portal</span>
              <span className="bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full text-[10px]">JSS 1A • Mathematics</span>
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
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 mt-4 flex justify-between items-center text-[10px]">
            <span className="text-purple-400">Mode: LETTER GRADES</span>
            <span className="text-slate-500">Graded by: Sarah Teacher</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1"><Check className="h-3 w-3" /> Saved</span>
          </div>
        </div>
      )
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
        'Interactive, cross-term analytics for school principals'
      ],
      color: 'from-emerald-500 to-teal-600',
      preview: (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl h-full flex flex-col justify-between font-mono text-[11px] text-slate-300">
          <div>
            <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-3">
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
      )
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
        'Detailed balance dashboards and outstanding collection reporting'
      ],
      color: 'from-amber-500 to-orange-600',
      preview: (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl h-full flex flex-col justify-between font-mono text-[11px] text-slate-300 font-sans">
          <div className="font-mono text-[11px]">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-3">
              <span className="text-amber-400 font-bold flex items-center gap-1.5"><Banknote className="h-3.5 w-3.5" /> Billing Ledger</span>
              <span className="bg-rose-500/15 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full text-[10px]">Unpaid Balance</span>
            </div>
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 mb-3">
              <div className="flex justify-between items-center text-xs font-semibold text-slate-100">
                <span>Tuition & Library Fee</span>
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
              <div className="flex justify-between border-t border-slate-800/80 pt-1.5 font-bold">
                <span>Remaining Balance:</span>
                <span className="text-rose-400">GBP 2,500.00</span>
              </div>
            </div>
          </div>
          <button className="w-full bg-amber-500 text-slate-950 font-bold rounded-lg py-2 mt-4 text-[10.5px] hover:bg-amber-400 transition-colors text-center shadow-lg font-mono">
            + Record Partial Payment
          </button>
        </div>
      )
    }
  ];

  // pricing tier data
  const pricingPlans = [
    {
      name: 'Starter',
      price: billingCycle === 'yearly' ? 39 : 49,
      description: 'Ideal for small primary schools launching digital management.',
      features: [
        'Up to 150 Active Students',
        'Student & Staff Directories',
        'Simple Attendance Registers',
        'Standard Grading System',
        'Subdomain Routing (.educore.com)',
        'Standard Email Support'
      ],
      cta: 'Start 14-Day Free Trial',
      popular: false,
      color: 'border-slate-800 bg-slate-900/50'
    },
    {
      name: 'Professional',
      price: billingCycle === 'yearly' ? 79 : 99,
      description: 'The sweet spot for growing primary and secondary schools.',
      features: [
        'Up to 800 Active Students',
        'Dynamic Subject & Timetable maps',
        'Class Collision Alerts',
        'Percentage & Letter Grades',
        'Complete Invoicing & Partial Fees Ledger',
        'PDF Report Card generation',
        'Priority Subdomain Support'
      ],
      cta: 'Begin Onboarding Now',
      popular: true,
      color: 'border-blue-500 bg-slate-900/80 ring-2 ring-blue-500/20'
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      description: 'Custom configurations for large multi-campus school districts.',
      features: [
        'Unlimited Active Students & Staff',
        'Multi-Campus Dashboards',
        'Fully Configurable Grading Boundary matrices',
        'Custom Domain routing integration',
        'Automated Invoicing Integrations',
        'Dedicated SLA & Phone Support',
        'Custom feature engineering paths'
      ],
      cta: 'Contact Sales Department',
      popular: false,
      color: 'border-slate-800 bg-slate-900/50'
    }
  ];

  // FAQs
  const faqs = [
    {
      q: 'How does multi-tenant data isolation work?',
      a: 'EduCore utilizes absolute multi-tenant database isolation. Every single database query strictly requires and scopes against a unique, server-validated schoolId. Access credentials, courses, and fees of other schools can never intersect or cross-contaminate under any circumstances.'
    },
    {
      q: 'Can we configure unique letter grading boundary criteria?',
      a: 'Absolutely. During registration or via the Admin settings panel, each school configures their custom grading scheme. You can store continuous assessments numerically, and EduCore will dynamically evaluate and render corresponding letter grades based on your exact boundaries.'
    },
    {
      q: 'What is a subdomain portal router?',
      a: 'Every school gets an isolated subdomain (e.g. greenfield.localhost:3000 or summit.localhost:3000). Staff and administrators simply navigate to their own URL slug to access their distinct, branded school management interface.'
    },
    {
      q: 'Are report cards ready for official release?',
      a: 'Yes. EduCore generates professionally styled, legally compliant A4 PDF report cards aggregating student details, term continuous assessments, letter-mapped grades, class teacher signatures, and attendance totals, ready for bulk downloading.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white font-sans overflow-x-hidden relative">
      
      {/* Background ambient lighting effects */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full filter blur-[100px] pointer-events-none" />
      <div className="absolute top-[40vh] right-1/4 w-96 h-96 bg-purple-600/10 rounded-full filter blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[20vh] left-1/3 w-[500px] h-[500px] bg-emerald-600/5 rounded-full filter blur-[130px] pointer-events-none" />

      {/* Navigation Bar */}
      <header className="fixed top-0 left-0 w-full z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-900">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold text-base">
              EC
            </div>
            <span className="font-display text-xl font-bold tracking-tight">
              <span className="text-white">Edu</span>
              <span className="bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">Core</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#portal" className="hover:text-white transition-colors">Portal Finder</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing Plans</a>
            <a href="#faqs" className="hover:text-white transition-colors">FAQs</a>
          </nav>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => router.push('/onboarding')}
              className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-500 active:scale-95 transition-all shadow-lg shadow-blue-600/20 flex items-center gap-1.5"
            >
              Onboard School <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 max-w-7xl mx-auto relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-semibold text-blue-400">
              <Sparkles className="h-3.5 w-3.5 text-blue-400" /> Multi-Tenant Academic OS
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-white">
              The Sovereign <br />
              <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                Operating System
              </span> <br />
              for Modern Schools.
            </h1>
            <p className="text-slate-400 text-base md:text-lg max-w-xl mx-auto lg:mx-0 font-normal leading-relaxed">
              Legally compliant school record-keeping, multi-tenant data isolation, grading scale engines, weekly timetables, and billing structures. Built specifically for forward-thinking primary & secondary academies.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start pt-2">
              <a 
                href="#portal"
                className="px-6 py-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-white font-medium text-sm transition-all hover:bg-slate-850 flex items-center justify-center gap-2"
              >
                <Search className="h-4 w-4 text-blue-400" /> Find Your School Portal
              </a>
              <button 
                onClick={() => router.push('/onboarding')}
                className="px-6 py-3 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm transition-all shadow-xl shadow-blue-500/10 flex items-center justify-center gap-2"
              >
                Register New School Tenant <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-6 pt-10 border-t border-slate-900/60 max-w-lg mx-auto lg:mx-0">
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white font-mono">100%</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">SaaS Tenant Isolation</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white font-mono">&lt; 15ms</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">DB Fetch Latency</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold text-white font-mono">A4 PDF</div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">Report Card Exports</div>
              </div>
            </div>
          </div>

          {/* Interactive Hero Widget */}
          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-1.5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-30 animate-pulse" />
            <div className="relative bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
              
              <div className="flex items-center justify-between pb-4 border-b border-slate-900">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-500" />
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                </div>
                <span className="text-[11px] font-mono text-slate-500">educore-portal-router.sys</span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5 text-center">
                  <h3 className="text-md font-bold text-white flex items-center justify-center gap-1.5">
                    <Globe className="h-4 w-4 text-blue-400" /> Subdomain Portal Router
                  </h3>
                  <p className="text-xs text-slate-400">
                    Already registered? Enter your slug to route to your school dashboard.
                  </p>
                </div>

                <form onSubmit={handleLaunchPortal} className="space-y-3.5">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-slate-500 text-xs font-mono">https://</span>
                    </div>
                    <input 
                      type="text"
                      required
                      placeholder="greenfield"
                      value={subdomainInput}
                      onChange={(e) => setSubdomainInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-850 hover:border-slate-800 focus:border-blue-600 focus:outline-none rounded-lg pl-14 pr-32 py-3 text-sm font-semibold tracking-wide text-white placeholder-slate-650 transition-all font-mono"
                    />
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                      <span className="text-slate-500 text-xs font-mono">.localhost:3000</span>
                    </div>
                  </div>

                  {/* Subdomain suggestions & Live checks */}
                  <div className="min-h-5 flex items-center justify-between text-[11px]">
                    {subdomainInput.trim() ? (
                      <div className="flex items-center gap-1">
                        {checkingSlug ? (
                          <span className="text-slate-500 flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-slate-500 animate-ping" /> Checking...
                          </span>
                        ) : slugStatus === 'found' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Active School Registered
                          </span>
                        ) : slugStatus === 'not-found' ? (
                          <span className="text-amber-400 font-semibold">
                            Not Registered (Slug Available)
                          </span>
                        ) : (
                          <span className="text-rose-400">Status Lookup Failed</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-500">Suggestions:</span>
                    )}

                    {!subdomainInput.trim() && (
                      <div className="flex gap-2 font-mono">
                        <button 
                          type="button"
                          onClick={() => handlePresetSlug('greenfield')}
                          className="bg-slate-900 border border-slate-850 hover:border-slate-800 text-[10px] text-slate-400 px-2 py-0.5 rounded transition-all hover:text-white"
                        >
                          greenfield
                        </button>
                        <button 
                          type="button"
                          onClick={() => handlePresetSlug('summit')}
                          className="bg-slate-900 border border-slate-850 hover:border-slate-800 text-[10px] text-slate-400 px-2 py-0.5 rounded transition-all hover:text-white"
                        >
                          summit
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={slugStatus !== 'found' || checkingSlug}
                    className={`w-full py-3 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                      slugStatus === 'found'
                        ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20'
                        : 'bg-slate-900 text-slate-500 border border-slate-850 cursor-not-allowed'
                    }`}
                  >
                    Go to Portal Login <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </div>

              {/* Dev Note Card */}
              <div className="p-3 bg-slate-900/60 border border-slate-900 rounded-lg text-[10px] text-slate-400 leading-relaxed font-mono">
                <span className="text-blue-400 font-bold block mb-1">Developer Sandbox:</span>
                The local seed registers <code className="text-slate-200">greenfield</code> & <code className="text-slate-200">summit</code>. Simply click either above to run domain checks, and ensure you have them mapped inside your local host list.
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* Feature Pillar Interactive Tabs */}
      <section id="features" className="py-24 bg-slate-900/30 border-y border-slate-900 relative">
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
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10'
                    : 'bg-slate-900 text-slate-400 border border-slate-850 hover:bg-slate-850 hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.title}</span>
              </button>
            ))}
          </div>

          {/* Tab Viewer panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-slate-950/60 border border-slate-900 rounded-2xl p-6 md:p-10 shadow-2xl">
            
            <div className="lg:col-span-6 space-y-5">
              <span className="text-blue-400 text-xs uppercase tracking-widest font-extrabold">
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
                    <span className="h-4.5 w-4.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0 mt-0.5 font-bold">✓</span>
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

      {/* Pricing Section */}
      <section id="pricing" className="py-24 max-w-7xl mx-auto px-6 space-y-12">
        
        <div className="text-center max-w-xl mx-auto space-y-4">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            Transparent Pricing Models
          </h2>
          <p className="text-slate-400 text-sm md:text-base leading-relaxed">
            Choose the plan that matches your student cohorts. Pay only for active students under total database isolation.
          </p>

          {/* Toggle Monthly / Yearly */}
          <div className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-slate-900 border border-slate-850 mt-4 text-xs font-semibold">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1.5 rounded-md transition-all ${
                billingCycle === 'monthly'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-3 py-1.5 rounded-md transition-all flex items-center gap-1 ${
                billingCycle === 'yearly'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Yearly Saver <span className="bg-white/10 text-[9px] px-1.5 py-0.5 rounded-full font-bold">Save 20%</span>
            </button>
          </div>
        </div>

        {/* Pricing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch pt-6">
          {pricingPlans.map((plan, idx) => (
            <div 
              key={idx}
              className={`border rounded-2xl p-6 md:p-8 flex flex-col justify-between transition-all relative ${plan.color}`}
            >
              {plan.popular && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-blue-600 text-white text-[10px] uppercase tracking-widest font-extrabold border border-blue-400 shadow-md">
                  Most Popular
                </span>
              )}

              <div className="space-y-5">
                <div>
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  <p className="text-[11px] text-slate-500 leading-relaxed mt-1">{plan.description}</p>
                </div>

                <div className="flex items-baseline gap-1.5 py-2 border-y border-slate-900">
                  {typeof plan.price === 'number' ? (
                    <>
                      <span className="text-3xl font-extrabold text-white font-mono">£{plan.price}</span>
                      <span className="text-xs text-slate-500">/ month</span>
                    </>
                  ) : (
                    <span className="text-3xl font-extrabold text-white font-mono">{plan.price}</span>
                  )}
                  {billingCycle === 'yearly' && typeof plan.price === 'number' && (
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded px-1.5 py-0.5 ml-2 font-bold font-mono">
                      Billed Annually
                    </span>
                  )}
                </div>

                <div className="space-y-3.5 text-xs text-slate-400">
                  {plan.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button 
                onClick={() => router.push('/onboarding')}
                className={`w-full py-3 rounded-lg text-xs font-bold transition-all mt-8 flex items-center justify-center gap-1.5 active:scale-95 ${
                  plan.popular
                    ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20'
                    : 'bg-slate-900 border border-slate-800 text-slate-350 hover:border-slate-700 hover:text-white'
                }`}
              >
                {plan.cta} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

      </section>

      {/* Trust Badges */}
      <section className="py-16 bg-slate-950/40 border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-6">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Engineered For Total Security and Legal Standard Auditing</p>
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12 opacity-60">
            <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs font-mono tracking-wider"><ShieldCheck className="h-4 w-4 text-emerald-400" /> GDPR COMPLIANT</div>
            <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs font-mono tracking-wider"><Zap className="h-4 w-4 text-blue-400" /> NEXTJS APP ROUTER</div>
            <div className="flex items-center gap-1.5 text-slate-300 font-bold text-xs font-mono tracking-wider"><Globe className="h-4 w-4 text-purple-400" /> DNS SUBDOMAINS</div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faqs" className="py-24 bg-slate-900/20 border-t border-slate-900 relative">
        <div className="max-w-4xl mx-auto px-6 space-y-12">
          
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight text-white flex items-center justify-center gap-2">
              <HelpCircle className="h-7 w-7 text-blue-500" /> Frequently Asked Questions
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed max-w-md mx-auto">
              Got questions about database compliance, dynamic reports, or subdomain routing setups? We have answers.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div 
                key={idx}
                className="bg-slate-950/40 border border-slate-900 rounded-xl overflow-hidden transition-all duration-200"
              >
                <button
                  onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left font-bold text-sm text-slate-200 hover:text-white hover:bg-slate-900/25 transition-colors focus:outline-none"
                >
                  <span>{faq.q}</span>
                  <span className={`text-slate-500 transition-transform duration-200 font-mono text-base ${expandedFaq === idx ? 'rotate-95 text-blue-400' : ''}`}>
                    {expandedFaq === idx ? '−' : '+'}
                  </span>
                </button>
                {expandedFaq === idx && (
                  <div className="p-5 pt-0 text-xs text-slate-450 border-t border-slate-900/40 leading-relaxed font-sans">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* CTA Onboarding Section */}
      <section className="py-20 max-w-7xl mx-auto px-6">
        <div className="relative rounded-2xl bg-gradient-to-r from-blue-900/30 via-indigo-900/20 to-purple-900/30 border border-blue-500/10 p-8 md:p-12 text-center space-y-6 shadow-2xl overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/5 rounded-full filter blur-[80px] pointer-events-none" />
          
          <div className="max-w-xl mx-auto space-y-4">
            <span className="text-blue-400 text-xs uppercase tracking-widest font-extrabold">Instant SaaS Onboarding</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">
              Ready to Sovereignly Digitalize Your Academy?
            </h2>
            <p className="text-slate-450 text-xs md:text-sm leading-relaxed">
              Launch a brand-new multi-tenant school instance under 2 minutes. Configure customized terms, currency codes, and HSL boundaries instantly.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
            <button 
              onClick={() => router.push('/onboarding')}
              className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-xl shadow-blue-600/10 active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              Create New School Instance <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <a 
              href="#portal"
              className="px-6 py-3 rounded-lg bg-slate-950 border border-slate-850 hover:border-slate-800 text-slate-300 font-medium text-sm transition-all hover:text-white flex items-center justify-center gap-1.5"
            >
              Staff Portal Access
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-12 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs">EC</div>
              <span className="font-display font-bold text-md text-white">EduCore</span>
            </div>
            <p className="leading-relaxed text-[11px]">
              Advanced multi-tenant school management software designed for legally correct, compliant, and sovereign academy records.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-slate-300 mb-3 uppercase tracking-wider text-[10px]">Technical Stack</h4>
            <ul className="space-y-2 text-[11px]">
              <li>Next.js 14 (App Router)</li>
              <li>MongoDB & Mongoose</li>
              <li>NextAuth (JWT Roles)</li>
              <li>Tailwind CSS Styling</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-300 mb-3 uppercase tracking-wider text-[10px]">V1 Module Coverage</h4>
            <ul className="space-y-2 text-[11px]">
              <li>Student Life Cycle Ledger</li>
              <li>Academic Collisions</li>
              <li>Dynamic Letter Boundaries</li>
              <li>Finance & Fee Ledgers</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-slate-300 mb-3 uppercase tracking-wider text-[10px]">Compliance Sovereignty</h4>
            <ul className="space-y-2 text-[11px]">
              <li> GDPR Strict Data Scoping</li>
              <li> 100% Tenant Isolation</li>
              <li> Non-contaminating Queries</li>
              <li> Local Dev Sandbox Seeded</li>
            </ul>
          </div>

        </div>

        <div className="max-w-7xl mx-auto px-6 pt-8 mt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} EduCore Inc. All rights reserved.</p>
          <div className="flex gap-4 font-mono text-[10px] text-slate-650">
            <span>Server Time: 2026-06-02</span>
            <span>Status: Operational</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
