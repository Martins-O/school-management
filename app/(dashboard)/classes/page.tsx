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

  function renderClassGroup(title: string, items: ClassItem[]) {
    return (
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-4">{title}</h2>
        {items.length === 0 ? (
          <p className="text-sm text-text-muted">No classes found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((c) => {
              const teacherName = getTeacherName(c.teacherId);
              const count = c.studentIds?.length || 0;
              return (
                <div
                  key={c._id}
                  className="rounded-lg border border-border bg-surface p-4 hover:shadow-sm cursor-pointer transition-shadow"
                  onClick={() => router.push(`/classes/${c._id}`)}
                >
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-text-primary">{c.name}</h3>
                    <Badge variant={c.level === 'PRIMARY' ? 'success' : 'info'}>
                      {c.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                    </Badge>
                  </div>
                  <p className="text-sm text-text-muted mt-1">{c.academicYear}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-text-muted">
                        {count} student{count !== 1 ? 's' : ''}
                      </span>
                    </div>
                    {teacherName ? (
                      <span className="text-xs text-primary truncate max-w-[140px]">
                        {teacherName}
                      </span>
                    ) : (
                      <span className="text-xs text-text-muted">No teacher</span>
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
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1
          className="text-2xl font-semibold text-text-primary"
          style={{ fontFamily: 'var(--font-dm-serif-display)' }}
        >
          Classes
        </h1>
        {isAdmin && (
          <Button onClick={() => router.push('/classes/create')}>
            <Plus className="h-4 w-4" />
            Create Class
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
      )}

      {loading ? (
        <LoadingSkeleton lines={6} />
      ) : (
        <>
          {renderClassGroup('Primary', primaryClasses)}
          {renderClassGroup('Secondary', secondaryClasses)}
        </>
      )}
    </div>
  );
}
