'use client';

interface AuthSplitLayoutProps {
  children: React.ReactNode;
  schoolName?: string;
}

export function AuthSplitLayout({ children, schoolName }: AuthSplitLayoutProps) {
  return (
    <div className="flex min-h-screen">
      {/* Left branding panel — hidden on mobile */}
      <div className="hidden lg:flex lg:w-[40%] bg-primary flex-col items-center justify-center p-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-white" />
          <div className="absolute bottom-20 right-10 w-48 h-48 rounded-full bg-white" />
        </div>
        <div className="relative z-10 text-center max-w-md">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm mb-6">
            <span className="text-2xl font-bold text-white">E</span>
          </div>
          <h1 className="font-display text-3xl font-bold mb-3">EduCore</h1>
          <p className="text-white/80 text-sm leading-relaxed">
            Your complete school management solution. Manage students, staff,
            academics, attendance, and finances — all in one place.
          </p>
          {schoolName && (
            <div className="mt-8 pt-8 border-t border-white/20">
              <p className="text-sm text-white/60 mb-2">Setting up for</p>
              <p className="font-display text-xl">{schoolName}</p>
            </div>
          )}
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col items-center justify-center bg-background p-6 lg:p-12 min-h-screen">
        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white text-sm font-bold">
            E
          </div>
          <span className="font-display text-xl text-text-primary">EduCore</span>
        </div>
        <div className="w-full max-w-2xl">
          {children}
        </div>
      </div>
    </div>
  );
}
