'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isAdmin = session?.user?.role === 'ADMIN';

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch('/api/classes?limit=100');
        const json = await res.json();

        if (!json.success) {
          setError(json.error || 'Failed to load classes');
          return;
        }

        setClasses(json.data.classes);
      } catch {
        setError('Failed to load classes');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const primaryClasses = classes.filter((c) => c.level === 'PRIMARY');
  const secondaryClasses = classes.filter((c) => c.level === 'SECONDARY');

  function renderClassGroup(title: string, items: ClassItem[]) {
    return (
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-4">{title}</h2>
        {items.length === 0 ? (
          <p className="text-sm text-text-muted ml-2">No classes found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((c) => (
              <div
                key={c._id}
                className="rounded-lg border border-border bg-surface p-4 hover:shadow-sm cursor-pointer"
                onClick={() => router.push(`/classes/${c._id}`)}
              >
                <h3 className="font-semibold text-text-primary">{c.name}</h3>
                <p className="text-sm text-text-muted mt-1">{c.academicYear}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-text-muted">
                    {c.studentIds?.length || 0} student{(c.studentIds?.length || 0) !== 1 ? 's' : ''}
                  </span>
                  {c.teacherId && (
                    <span className="text-xs text-primary">Teacher assigned</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Classes</h1>
        {isAdmin && (
          <Button onClick={() => router.push('/classes/create')}>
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
