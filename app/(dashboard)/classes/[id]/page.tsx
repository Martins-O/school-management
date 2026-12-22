'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, UserMinus, GraduationCap, Calendar, Users, Edit3, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

interface Student {
  _id: string;
  firstName: string;
  lastName: string;
  gender: string;
  status: string;
}

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
}

interface ClassDetail {
  _id: string;
  name: string;
  level: string;
  academicYear: string;
  teacherId: string | null;
  studentIds: string[];
}

export default function ClassDetailPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();

  const [cls, setCls] = useState<ClassDetail | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdmin = session?.user?.role === 'ADMIN';
  const id = params.id as string;

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const [classRes, staffRes] = await Promise.all([
          fetch(`/api/classes/${id}/students`),
          fetch('/api/staff?limit=200'),
        ]);

        const classJson = await classRes.json();
        const staffJson = await staffRes.json();

        if (!classJson.success) {
          setError(classJson.error || 'Failed to load class');
          return;
        }

        setCls(classJson.data.class);
        setStudents(classJson.data.students ?? []);
        if (staffJson.success) {
          setStaff(staffJson.data.staff ?? []);
        }
      } catch {
        setError('Failed to load class');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  function getTeacherName(teacherId: string | null) {
    if (!teacherId) return null;
    const teacher = staff.find((s) => s._id === teacherId);
    return teacher ? `${teacher.firstName} ${teacher.lastName}` : null;
  }

  function getInitials(first: string, last: string) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton lines={2} className="h-32 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <LoadingSkeleton lines={4} className="md:col-span-1 h-64 rounded-2xl" />
          <LoadingSkeleton lines={6} className="md:col-span-2 h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-danger/10 p-6 text-danger border border-danger/20 backdrop-blur-sm">
        <ShieldAlert className="w-5 h-5" />
        <span className="font-medium">{error}</span>
      </div>
    );
  }

  if (!cls) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center mb-4">
          <Users className="w-8 h-8 text-text-muted" />
        </div>
        <h3 className="text-xl font-medium text-text-primary mb-1">Class Not Found</h3>
        <p className="text-text-secondary">The class you are looking for does not exist or has been removed.</p>
        <Button onClick={() => router.push('/classes')} className="mt-6" variant="secondary">
          Return to Classes
        </Button>
      </div>
    );
  }

  const teacherName = getTeacherName(cls.teacherId);
  const isPrimary = cls.level === 'PRIMARY';

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Navigation */}
      <button
        onClick={() => router.push('/classes')}
        className="group flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
      >
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-surface border border-border group-hover:border-border-strong group-hover:shadow-sm transition-all duration-300">
          <ArrowLeft className="h-4 w-4" />
        </div>
        Back to Classes
      </button>

      {/* Hero Banner */}
      <div className={`relative overflow-hidden rounded-3xl ${isPrimary ? 'bg-gradient-to-br from-primary to-primary-dark text-on-primary' : 'bg-gradient-to-br from-accent to-accent-dark text-white'} shadow-lg`}>
        <div className="absolute inset-0 bg-grid-white bg-grid opacity-40" />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 blur-3xl rounded-full"></div>
        <div className="relative p-8 md:p-12 flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/10 text-sm font-medium">
              <GraduationCap className="w-4 h-4" />
              {isPrimary ? 'Primary Education' : 'Secondary Education'}
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-dm-serif-display)' }}>
              {cls.name}
            </h1>
            <div className="flex items-center gap-4 text-on-primary/80">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                <span>{cls.academicYear}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                <span>{students.length} Enrolled</span>
              </div>
            </div>
          </div>
          {isAdmin && (
            <button
              onClick={() => router.push(`/classes/${cls._id}/edit`)}
              className="flex items-center gap-2 px-6 py-2.5 bg-cream text-ink rounded-full font-medium hover:bg-cream/90 hover:scale-105 hover:shadow-lg transition-all duration-300 focus:ring-4 focus:ring-white/30"
            >
              <Edit3 className="w-4 h-4" />
              Edit Class
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left column — class info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-surface rounded-3xl p-6 border border-border shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-primary/10 to-transparent rounded-bl-full -z-0 opacity-50 group-hover:opacity-100 transition-opacity duration-500"></div>
            <h2 className="text-lg font-bold text-text-primary mb-6 relative z-10 flex items-center gap-2">
              <div className="w-1.5 h-6 rounded-full bg-primary"></div>
              Class Details
            </h2>
            <dl className="space-y-5 relative z-10">
              <div className="p-4 rounded-2xl bg-background border border-border/60 hover:bg-border/30 transition-colors">
                <dt className="text-xs font-bold text-text-muted uppercase tracking-wider mb-1">Level</dt>
                <dd className="text-sm font-semibold text-text-primary flex items-center gap-2">
                  <Badge variant={isPrimary ? 'success' : 'info'}>
                    {isPrimary ? 'Primary' : 'Secondary'}
                  </Badge>
                </dd>
              </div>
              <div className="p-4 rounded-2xl bg-background border border-border/60 hover:bg-border/30 transition-colors">
                <dt className="text-xs font-bold text-text-muted uppercase tracking-wider mb-1">Academic Year</dt>
                <dd className="text-sm font-semibold text-text-primary">{cls.academicYear}</dd>
              </div>
              <div className="p-4 rounded-2xl bg-background border border-border/60 hover:bg-border/30 transition-colors">
                <dt className="text-xs font-bold text-text-muted uppercase tracking-wider mb-1">Class Teacher</dt>
                <dd className="text-sm font-medium">
                  {teacherName ? (
                    <button
                      onClick={() => router.push(`/staff/${cls.teacherId}`)}
                      className="group/teacher flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs group-hover/teacher:scale-110 transition-transform">
                        {getInitials(teacherName.split(' ')[0], teacherName.split(' ')[1] || '')}
                      </div>
                      <span className="text-primary font-semibold group-hover/teacher:text-primary-dark transition-colors">
                        {teacherName}
                      </span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-text-muted italic bg-surface px-3 py-1.5 rounded-lg border border-dashed border-border-strong">
                      Not assigned
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {isAdmin && !teacherName && (
            <div className="bg-warning-light rounded-3xl p-6 border border-warning/20 relative overflow-hidden">
              <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-warning/20 rounded-full blur-xl"></div>
              <h3 className="font-semibold text-text-primary mb-2 relative z-10">Action Required</h3>
              <p className="text-sm text-text-secondary mb-4 relative z-10">
                This class currently has no assigned teacher. Assigning a teacher enables proper class management.
              </p>
              <Button
                onClick={() => router.push(`/classes/${cls._id}/edit`)}
                variant="secondary"
                className="w-full relative z-10 bg-surface hover:bg-warning/10 border-warning/20 text-warning transition-colors"
              >
                Assign Teacher
              </Button>
            </div>
          )}
        </div>

        {/* Right column — student list */}
        <div className="lg:col-span-2">
          <div className="bg-surface rounded-3xl p-6 border border-border shadow-sm h-full">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
              <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
                <div className="w-1.5 h-6 rounded-full bg-accent"></div>
                Student Roster
              </h2>
              <span className="px-3 py-1 bg-background text-text-secondary rounded-full text-xs font-bold">
                {students.length} Total
              </span>
            </div>

            {students.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-border rounded-2xl bg-background/50">
                <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mb-4 shadow-sm">
                  <Users className="w-8 h-8 text-text-muted" />
                </div>
                <h3 className="text-text-primary font-medium mb-1">No Students Yet</h3>
                <p className="text-sm text-text-secondary max-w-sm">
                  There are no students enrolled in this class for the current academic year.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {students.map((s, idx) => (
                  <div
                    key={s._id}
                    className="group relative flex items-center justify-between rounded-2xl border border-border bg-surface p-4 hover:border-primary/30 hover:shadow-md hover:-translate-y-1 cursor-pointer transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
                    style={{ animationDelay: `${idx * 50}ms` }}
                    onClick={() => router.push(`/students/${s._id}`)}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="relative">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 text-sm font-bold text-primary group-hover:scale-110 group-hover:from-primary group-hover:to-primary-dark group-hover:text-on-primary transition-all duration-500 shadow-inner">
                          {getInitials(s.firstName, s.lastName)}
                        </div>
                        <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-surface ${s.status === 'ACTIVE' ? 'bg-success' : 'bg-text-muted'}`}></div>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-text-primary truncate group-hover:text-primary transition-colors">
                          {s.firstName} {s.lastName}
                        </p>
                        <p className="text-xs font-medium text-text-secondary capitalize">{s.gender.toLowerCase()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {isAdmin && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            // Remove from class logic here
                          }}
                          className="opacity-0 group-hover:opacity-100 flex items-center justify-center w-8 h-8 rounded-full bg-danger/10 text-danger hover:bg-danger hover:text-white transition-all duration-300"
                          title="Remove from class"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
