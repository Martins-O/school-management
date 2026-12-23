'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { GraduationCap, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { useClasses } from '@/hooks/useClasses';
import { useApi } from '@/hooks/useApi';
import { useState } from 'react';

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
  teacherId?: string;
  studentIds: string[];
}

interface StaffResponse {
  staff: StaffMember[];
}

export default function ClassListPage() {
  const { data: session } = useSession();
  const router = useRouter();

  const isAdmin = session?.user?.role === 'ADMIN';
  const { classes, loading: classesLoading, error: classesError } = useClasses();
  const { data: staffData, loading: staffLoading } = useApi<StaffResponse>('/api/staff?limit=200');

  const [promoteOpen, setPromoteOpen] = useState(false);
  const [fromClassId, setFromClassId] = useState('');
  const [toClassId, setToClassId] = useState('');
  const [promoting, setPromoting] = useState(false);
  const [promoteError, setPromoteError] = useState('');
  const [promoteSuccess, setPromoteSuccess] = useState('');

  async function handlePromote() {
    setPromoteError('');
    setPromoteSuccess('');
    if (!fromClassId || !toClassId || fromClassId === toClassId) {
      setPromoteError('Select two different classes.');
      return;
    }
    setPromoting(true);
    try {
      const res = await fetch('/api/students/promote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromClassId, toClassId }),
      });
      const json = await res.json();
      if (!json.success) {
        setPromoteError(json.error || 'Promotion failed');
        return;
      }
      setPromoteSuccess(`Promoted ${json.data.promoted} student(s).`);
    } catch {
      setPromoteError('Promotion failed');
    } finally {
      setPromoting(false);
    }
  }

  const staff = staffData?.staff ?? [];
  const loading = classesLoading || staffLoading;
  const error = classesError;

  function getTeacherName(teacherId: string | undefined | null) {
    if (!teacherId) return null;
    const teacher = staff.find((s) => s._id === teacherId);
    return teacher ? `${teacher.firstName} ${teacher.lastName}` : null;
  }

  const primaryClasses = classes.filter((c) => c.level === 'PRIMARY');
  const secondaryClasses = classes.filter((c) => c.level === 'SECONDARY');

  function renderClassGroup(title: string, items: ClassItem[], colorTheme: 'primary' | 'info') {
    const isPrimaryTheme = colorTheme === 'primary';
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
          <EmptyState
            icon={GraduationCap}
            title={`No ${title.toLowerCase()} classes registered`}
            description="Create a class to get started."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((c) => {
              const teacherName = getTeacherName(c.teacherId);
              const count = c.studentIds?.length || 0;
              return (
                <div
                  key={c._id}
                  className={`bg-surface border border-border/80 rounded-2xl p-5 shadow-xs hover:shadow-md cursor-pointer transition-all duration-300 ${borderAccentClass} group`}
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
            Manage your school&apos;s class directories, primary/secondary cohorts, and assignments.
          </p>
        </div>
        {isAdmin && (
          <div className="flex gap-2 shrink-0">
            <Button
              variant="secondary"
              onClick={() => setPromoteOpen(true)}
              className="rounded-xl h-11 px-5"
            >
              Promote Class
            </Button>
            <Button
              onClick={() => router.push('/classes/create')}
              className="shadow-md shadow-primary/10 hover:shadow-lg hover:shadow-primary/20 transition-all duration-300 font-medium rounded-xl h-11 px-5 flex items-center gap-2 group shrink-0"
            >
              <Plus className="h-4 w-4 transition-transform group-hover:rotate-90" />
              <span>Create New Class</span>
            </Button>
          </div>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <ErrorAlert
          title="Classes could not load"
          message={error}
          hint="Reload the page to try again. If the problem stays, sign in again."
        />
      )}

      {loading ? (
        <div className="bg-surface border border-border/80 rounded-2xl p-6 shadow-xs">
          <LoadingSkeleton lines={6} />
        </div>
      ) : (
        <div className="space-y-10">
          {renderClassGroup('Primary', primaryClasses, 'primary')}
          {renderClassGroup('Secondary', secondaryClasses, 'info')}
        </div>
      )}

      {promoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md mx-4 rounded-2xl bg-surface border border-border shadow-xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-text-primary">Promote Class</h3>
            {promoteError && <p className="text-sm text-danger">{promoteError}</p>}
            {promoteSuccess && <p className="text-sm text-success">{promoteSuccess}</p>}
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1 block">From class</label>
              <select
                value={fromClassId}
                onChange={(e) => setFromClassId(e.target.value)}
                className="w-full rounded-md border border-border px-3 py-2 text-sm"
              >
                <option value="">Select</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-text-secondary mb-1 block">To class</label>
              <select
                value={toClassId}
                onChange={(e) => setToClassId(e.target.value)}
                className="w-full rounded-md border border-border px-3 py-2 text-sm"
              >
                <option value="">Select</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPromoteOpen(false)}>Cancel</Button>
              <Button onClick={handlePromote} loading={promoting}>Promote</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
