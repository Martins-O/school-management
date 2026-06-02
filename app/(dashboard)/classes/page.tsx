'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

interface StaffMember {
  _id: string;
  firstName: string;
  lastName: string;
}

interface ClassItem {
  _id: string;
  name: string;
  level: string;
  academicYear: string;
  teacherId: string | null;
  studentIds: string[];
}

export default function ClassListPage() {
  const { data: session } = useSession();
  const router = useRouter();

  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const [classRes, staffRes] = await Promise.all([
          fetch('/api/classes?limit=100'),
          fetch('/api/staff?limit=200'),
        ]);

        const classJson = await classRes.json();
        const staffJson = await staffRes.json();

        if (!classJson.success) {
          setError(classJson.error || 'Failed to load classes');
          return;
        }

        setClasses(classJson.data.classes);
        if (staffJson.success) {
          setStaff(staffJson.data.staff ?? []);
        }
      } catch {
        setError('Failed to load classes');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  function getTeacherName(teacherId: string | null) {
    if (!teacherId) return null;
    const teacher = staff.find((s) => s._id === teacherId);
    return teacher ? `${teacher.firstName} ${teacher.lastName}` : null;
  }

  const primaryClasses = classes.filter((c) => c.level === 'PRIMARY');
  const secondaryClasses = classes.filter((c) => c.level === 'SECONDARY');

  function renderClassGroup(title: string, items: ClassItem[], colorTheme: 'primary' | 'info') {
    const isPrimaryTheme = colorTheme === 'primary';
    const accentClass = isPrimaryTheme ? 'text-primary' : 'text-info';
    const borderAccentClass = isPrimaryTheme ? 'hover:border-primary/30' : 'hover:border-info/30';
    const bgAccentClass = isPrimaryTheme ? 'bg-primary/5 text-primary' : 'bg-info/5 text-info';

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-border/40">
          <div className={`h-2.5 w-2.5 rounded-full ${isPrimaryTheme ? 'bg-primary' : 'bg-info'}`} />
          <h2 className="text-lg font-bold tracking-tight text-text-primary uppercase">{title} Stream</h2>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-background border border-border text-text-secondary font-mono">
            {items.length} classes
          </span>
        </div>

        {items.length === 0 ? (
          <div className="bg-white border border-border/80 rounded-2xl p-8 text-center">
            <p className="text-sm font-semibold text-text-secondary">No classes registered in this stream.</p>
            <p className="text-xs text-text-muted mt-0.5">Create a class to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((c) => {
              const teacherName = getTeacherName(c.teacherId);
              const count = c.studentIds?.length || 0;
              return (
                <div
                  key={c._id}
                  className={`bg-white border border-border/80 rounded-2xl p-5 shadow-xs hover:shadow-md cursor-pointer transition-all duration-300 ${borderAccentClass} group`}
                  onClick={() => router.push(`/classes/${c._id}`)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-extrabold text-text-primary text-base group-hover:text-primary transition-colors">
                        {c.name}
                      </h3>
                      <p className="text-xs text-text-muted font-semibold mt-0.5 font-mono">{c.academicYear}</p>
                    </div>
                    <Badge variant={c.level === 'PRIMARY' ? 'success' : 'info'}>
                      {c.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                    </Badge>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border/40 flex items-center justify-between">
                    <span className="text-xs font-semibold text-text-secondary bg-background border border-border px-2.5 py-1 rounded-lg">
                      {count} student{count !== 1 ? 's' : ''}
                    </span>
                    {teacherName ? (
                      <span className={`text-xs font-extrabold truncate max-w-[140px] px-2.5 py-1 rounded-lg ${bgAccentClass}`}>
                        {teacherName}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-text-muted italic">
                        Unassigned
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Dynamic Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border/80">
        <div>
          <h1
            className="text-3xl font-extrabold text-text-primary flex items-center gap-3 tracking-tight"
            style={{ fontFamily: 'var(--font-dm-serif-display)' }}
          >
            Academic Classes
            <span className="text-sm font-semibold px-3 py-1 bg-primary/10 text-primary rounded-full border border-primary/20">
              {classes.length} Active
            </span>
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Manage your school's class directories, primary/secondary cohorts, and assignments.
          </p>
        </div>
        {isAdmin && (
          <Button 
            onClick={() => router.push('/classes/create')}
            className="shadow-md shadow-primary/10 hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 font-medium rounded-xl h-11 px-5 flex items-center gap-2 group shrink-0"
          >
            <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
            <span>Create New Class</span>
          </Button>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-2xl bg-danger/5 border border-danger/25 p-4 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-border/80 rounded-2xl p-6 shadow-xs">
          <LoadingSkeleton lines={6} />
        </div>
      ) : (
        <div className="space-y-10">
          {renderClassGroup('Primary', primaryClasses, 'primary')}
          {renderClassGroup('Secondary', secondaryClasses, 'info')}
        </div>
      )}
    </div>
  );
}
