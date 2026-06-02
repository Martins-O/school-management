'use client';

import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { BookOpen, Clock, GraduationCap, ChevronRight } from 'lucide-react';

export default function AcademicHubPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const links = [
    {
      title: 'Subjects',
      description: 'Establish academic courses, codes, and school levels offered at your school.',
      href: '/academic/subjects',
      adminOnly: true,
      icon: BookOpen,
      color: 'from-blue-500 to-indigo-600',
      shadow: 'shadow-blue-500/10 hover:shadow-blue-500/20 hover:border-blue-500/30',
    },
    {
      title: 'Timetable',
      description: 'Configure and view weekly class calendars, teacher allocations, and schedules.',
      href: '/academic/timetable',
      adminOnly: false,
      icon: Clock,
      color: 'from-emerald-500 to-teal-600',
      shadow: 'shadow-emerald-500/10 hover:shadow-emerald-500/20 hover:border-emerald-500/30',
    },
    {
      title: 'Grade Book',
      description: 'Access bulk score sheets, calculate percentage boundaries, and enter marks.',
      href: '/academic/grades',
      adminOnly: false,
      icon: GraduationCap,
      color: 'from-purple-500 to-indigo-600',
      shadow: 'shadow-purple-500/10 hover:shadow-purple-500/20 hover:border-purple-500/30',
    },
  ];

  const visible = links.filter((l) => !l.adminOnly || isAdmin);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Header */}
      <div className="pb-6 border-b border-border/80">
        <h1
          className="text-3xl font-extrabold text-text-primary tracking-tight"
          style={{ fontFamily: 'var(--font-dm-serif-display)' }}
        >
          Academic Operations Hub
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Manage subject configurations, weekly class timetables, and student grade registers.
        </p>
      </div>

      {/* Premium Hub Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {visible.map((link) => {
          const Icon = link.icon;
          return (
            <div
              key={link.title}
              onClick={() => router.push(link.href)}
              className={`relative overflow-hidden bg-white border border-border/80 rounded-2xl p-6 cursor-pointer transition-all duration-300 hover:-translate-y-1 shadow-md ${link.shadow} group`}
            >
              {/* Background gradient splash */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-transparent to-black/5 rounded-bl-full pointer-events-none" />
              
              <div className="space-y-4">
                <div className={`inline-flex items-center justify-center p-3 rounded-xl bg-gradient-to-tr ${link.color} text-white shadow-md shadow-black/5`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-text-primary flex items-center justify-between gap-2 group-hover:text-primary transition-colors">
                    <span>{link.title}</span>
                    <ChevronRight className="h-4 w-4 text-text-muted transition-transform group-hover:translate-x-1" />
                  </h2>
                  <p className="mt-2 text-sm text-text-secondary leading-relaxed">
                    {link.description}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
