'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowRight, 
  Globe, 
  ShieldCheck,
  ArrowLeft
} from 'lucide-react';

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
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white font-sans overflow-x-hidden relative flex flex-col items-center p-6">

      {/* Background ambient lighting effects */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full filter blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full filter blur-[100px] pointer-events-none" />

      <div className="flex-1 flex flex-col items-center justify-center w-full py-12">
        <div className="w-full max-w-xl relative z-10 space-y-8">

          <div className="text-center space-y-4">
            <button 
              onClick={() => router.push('/')}
              className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-blue-400 transition-colors uppercase tracking-widest mb-4"
            >
              <ArrowLeft className="h-3 w-3" /> Back to Home
            </button>

            <div className="flex items-center justify-center gap-2.5 mb-2">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold text-lg">
                EC
              </div>
              <span className="font-display text-2xl font-bold tracking-tight text-white">
                EduCore <span className="text-blue-500 text-sm ml-1 uppercase tracking-tighter">Portal Finder</span>
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              Find Your School Workspace
            </h1>
            <p className="text-slate-400 text-sm md:text-base max-w-md mx-auto leading-relaxed">
              Enter your school&apos;s unique slug to be routed to your dedicated administrative dashboard and teacher portal.
            </p>
          </div>

          <div className="relative">
            <div className="absolute -inset-1.5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur opacity-25" />
            <div className="relative bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-10 shadow-2xl space-y-8">

              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-500" />
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                </div>
                <span className="text-[11px] font-mono text-slate-500 tracking-wider uppercase">Secure Router v2.4</span>
              </div>

              <form onSubmit={handleLaunchPortal} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-500 ml-1">
                    School Identification Slug
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Globe className="h-4.5 w-4.5 text-slate-600 group-focus-within:text-blue-500 transition-colors" />
                    </div>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. greenfield"
                      value={subdomainInput}
                      onChange={(e) => setSubdomainInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/5 focus:outline-none rounded-xl pl-12 pr-4 py-4 text-md font-bold tracking-wide text-white placeholder-slate-700 transition-all font-mono"
                    />
                  </div>
                </div>

                {/* Status Message */}
                <div className="min-h-[24px] flex items-center justify-between px-1">
                  {subdomainInput.trim() ? (
                    <div className="flex items-center gap-1.5">
                      {checkingSlug ? (
                        <span className="text-slate-500 text-xs font-semibold flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" /> Verifying identity...
                        </span>
                      ) : slugStatus === 'found' ? (
                        <span className="text-emerald-400 text-xs font-bold flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2">
                          <ShieldCheck className="h-4 w-4" /> Identity Verified: Ready for Login
                        </span>
                      ) : slugStatus === 'not-found' ? (
                        <span className="text-amber-400 text-xs font-semibold animate-in fade-in slide-in-from-left-2">
                          No registered school matches this slug.
                        </span>
                      ) : (
                        <span className="text-rose-400 text-xs font-semibold animate-in fade-in slide-in-from-left-2">
                          Connection error. Please retry.
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-slate-600 text-xs font-medium italic">Type your school&apos;s unique handle above.</span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={slugStatus !== 'found' || checkingSlug}
                  className={`w-full py-4 rounded-xl text-sm font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                    slugStatus === 'found'
                      ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-xl shadow-blue-600/20'
                      : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                  }`}
                >
                  Access Secure Portal <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="pt-6 border-t border-slate-800">
                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-3 text-center">Quick Access Sandbox</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button 
                    onClick={() => handlePresetSlug('greenfield')}
                    className="bg-slate-950 border border-slate-800 hover:border-blue-500/50 text-[10px] text-slate-400 hover:text-white px-3 py-2 rounded-lg transition-all font-mono"
                  >
                    greenfield
                  </button>
                  <button 
                    onClick={() => handlePresetSlug('summit')}
                    className="bg-slate-950 border border-slate-800 hover:border-blue-500/50 text-[10px] text-slate-400 hover:text-white px-3 py-2 rounded-lg transition-all font-mono"
                  >
                    summit
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center pt-4">
            <p className="text-xs text-slate-500">
              Don&apos;t have a school portal yet?{' '}
              <button 
                onClick={() => router.push('/onboarding')}
                className="text-blue-400 font-bold hover:underline"
              >
                Register your school instance here
              </button>
            </p>
          </div>

        </div>
      </div>

      <footer className="w-full py-8 text-center text-[10px] text-slate-600 uppercase tracking-[0.3em] font-bold mt-auto">
        EduCore Identity Management &copy; 2026
      </footer>

    </div>
  );

}
