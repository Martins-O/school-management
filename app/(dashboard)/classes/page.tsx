'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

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
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{title}</h2>
        {items.length === 0 ? (
          <p className="text-sm text-gray-500 ml-2">No classes found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((c) => (
              <div
                key={c._id}
                className="rounded-lg border border-gray-200 bg-white p-4 hover:shadow-sm cursor-pointer"
                onClick={() => router.push(`/dashboard/classes/${c._id}`)}
              >
                <h3 className="font-semibold text-gray-900">{c.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{c.academicYear}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-gray-400">
                    {c.studentIds?.length || 0} student{(c.studentIds?.length || 0) !== 1 ? 's' : ''}
                  </span>
                  {c.teacherId && (
                    <span className="text-xs text-blue-600">Teacher assigned</span>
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
        <h1 className="text-2xl font-bold text-gray-900">Classes</h1>
        {isAdmin && (
          <button
            onClick={() => router.push('/dashboard/classes/create')}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Create Class
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <p className="text-gray-500">Loading classes...</p>
      ) : (
        <>
          {renderClassGroup('Primary', primaryClasses)}
          {renderClassGroup('Secondary', secondaryClasses)}
        </>
      )}
    </div>
  );
}
