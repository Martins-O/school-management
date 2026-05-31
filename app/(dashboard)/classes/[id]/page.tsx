'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, UserMinus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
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
    return <LoadingSkeleton lines={4} />;
  }

  if (error) {
    return (
      <div className="rounded-md bg-danger-light p-3 text-sm text-danger">{error}</div>
    );
  }

  if (!cls) {
    return <p className="text-text-muted">Class not found.</p>;
  }

  const teacherName = getTeacherName(cls.teacherId);

  return (
    <div>
      <button
        onClick={() => router.push('/classes')}
        className="mb-4 flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Classes
      </button>

      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1
              className="text-2xl font-semibold text-text-primary"
              style={{ fontFamily: 'var(--font-dm-serif-display)' }}
            >
              {cls.name}
            </h1>
            <Badge variant={cls.level === 'PRIMARY' ? 'success' : 'info'}>
              {cls.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
            </Badge>
          </div>
          <p className="text-sm text-text-muted">{cls.academicYear}</p>
        </div>
        {isAdmin && (
          <Button
            variant="secondary"
            onClick={() => router.push(`/classes/${cls._id}/edit`)}
          >
            Edit
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left column — class info */}
        <div className="md:col-span-1 space-y-6">
          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">Class Info</h2>
            <dl className="space-y-4">
              <div>
                <dt className="text-xs font-medium text-text-muted uppercase tracking-wider">Level</dt>
                <dd className="mt-0.5 text-sm font-medium text-text-primary">
                  {cls.level === 'PRIMARY' ? 'Primary' : 'Secondary'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-muted uppercase tracking-wider">Academic Year</dt>
                <dd className="mt-0.5 text-sm text-text-primary">{cls.academicYear}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-muted uppercase tracking-wider">Class Teacher</dt>
                <dd className="mt-0.5">
                  {teacherName ? (
                    <button
                      onClick={() => router.push(`/staff/${cls.teacherId}`)}
                      className="text-sm font-medium text-primary hover:text-primary-dark transition-colors"
                    >
                      {teacherName}
                    </button>
                  ) : (
                    <span className="text-sm text-text-muted">
                      {isAdmin ? 'Not assigned' : 'Not assigned'}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-text-muted uppercase tracking-wider">Enrolled Students</dt>
                <dd className="mt-0.5 text-sm font-semibold text-text-primary">
                  {students.length}
                </dd>
              </div>
            </dl>
          </Card>

          {isAdmin && (
            <Card>
              <p className="text-sm text-text-muted">
                To assign a class teacher,{' '}
                <button
                  onClick={() => router.push(`/classes/${cls._id}/edit`)}
                  className="text-primary hover:text-primary-dark"
                >
                  edit the class
                </button>
                .
              </p>
            </Card>
          )}
        </div>

        {/* Right column — student list */}
        <div className="md:col-span-2">
          <Card>
            <h2 className="text-lg font-semibold text-text-primary mb-4">
              Students ({students.length})
            </h2>
            {students.length === 0 ? (
              <p className="text-sm text-text-muted">No active students in this class.</p>
            ) : (
              <div className="space-y-1">
                {students.map((s) => (
                  <div
                    key={s._id}
                    className="flex items-center justify-between rounded-md border border-border px-4 py-2.5 hover:bg-background cursor-pointer transition-colors"
                    onClick={() => router.push(`/students/${s._id}`)}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-medium text-primary">
                        {getInitials(s.firstName, s.lastName)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text-primary truncate">
                          {s.firstName} {s.lastName}
                        </p>
                        <p className="text-xs text-text-muted capitalize">{s.gender.toLowerCase()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={s.status === 'ACTIVE' ? 'success' : 'neutral'}>
                        {s.status}
                      </Badge>
                      {isAdmin && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            // Remove from class — requires API endpoint
                          }}
                          className="rounded-md p-1.5 text-text-muted hover:bg-danger-light hover:text-danger transition-colors"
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
          </Card>
        </div>
      </div>
    </div>
  );
}
