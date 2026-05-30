'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Table } from '@/components/ui/Table';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

interface Student extends Record<string, unknown> {
  _id: string;
  firstName: string;
  lastName: string;
  gender: string;
  status: string;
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`/api/classes/${params.id}/students`);
        const json = await res.json();

        if (!json.success) {
          setError(json.error || 'Failed to load class');
          return;
        }

        setCls(json.data.class);
        setStudents(json.data.students);
      } catch {
        setError('Failed to load class');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [params.id]);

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

  const columns = [
    { key: 'name', header: 'Name', render: (s: Student) => <span className="font-semibold text-text-primary">{s.firstName} {s.lastName}</span> },
    { key: 'gender', header: 'Gender', render: (s: Student) => <span className="capitalize text-text-secondary">{s.gender.toLowerCase()}</span> },
    { key: 'actions', header: 'Actions', render: (s: Student) => <button onClick={() => router.push(`/students/${s._id}`)} className="text-primary hover:text-primary-dark">View</button>, className: 'text-right' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{cls.name}</h1>
          <p className="text-sm text-text-muted">
            {cls.level === 'PRIMARY' ? 'Primary' : 'Secondary'} &middot; {cls.academicYear}
          </p>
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

      <Card className="mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Class Info</h2>
        <dl className="space-y-3">
          <div className="flex justify-between">
            <dt className="text-sm text-text-muted">Level</dt>
            <dd className="text-sm text-text-primary">{cls.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-text-muted">Academic Year</dt>
            <dd className="text-sm text-text-primary">{cls.academicYear}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-text-muted">Teacher</dt>
            <dd className="text-sm text-text-primary">
              {cls.teacherId ? (
                <button
                  onClick={() => router.push(`/staff/${cls.teacherId}`)}
                  className="text-primary hover:text-primary-dark"
                >
                  View Teacher Profile
                </button>
              ) : (
                <span className="text-text-muted">Not assigned</span>
              )}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-text-muted">Enrolled Students</dt>
            <dd className="text-sm text-text-primary">{students.length}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold text-text-primary mb-4">
          Students ({students.length})
        </h2>
        {students.length === 0 ? (
          <p className="text-sm text-text-muted">No active students in this class.</p>
        ) : (
          <Table
            columns={columns}
            data={students}
            emptyMessage="No active students in this class."
          />
        )}
      </Card>
    </div>
  );
}
