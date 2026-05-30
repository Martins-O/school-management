'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';

interface Student {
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
    return <p className="text-gray-500">Loading class details...</p>;
  }

  if (error) {
    return (
      <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
    );
  }

  if (!cls) {
    return <p className="text-gray-500">Class not found.</p>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{cls.name}</h1>
          <p className="text-sm text-gray-500">
            {cls.level === 'PRIMARY' ? 'Primary' : 'Secondary'} &middot; {cls.academicYear}
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => router.push(`/dashboard/classes/${cls._id}/edit`)}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Edit
          </button>
        )}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Class Info</h2>
        <dl className="space-y-3">
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Level</dt>
            <dd className="text-sm text-gray-900">{cls.level === 'PRIMARY' ? 'Primary' : 'Secondary'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Academic Year</dt>
            <dd className="text-sm text-gray-900">{cls.academicYear}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Teacher</dt>
            <dd className="text-sm text-gray-900">
              {cls.teacherId ? (
                <button
                  onClick={() => router.push(`/dashboard/staff/${cls.teacherId}`)}
                  className="text-blue-600 hover:text-blue-800"
                >
                  View Teacher Profile
                </button>
              ) : (
                <span className="text-gray-400">Not assigned</span>
              )}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Enrolled Students</dt>
            <dd className="text-sm text-gray-900">{students.length}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Students ({students.length})
        </h2>
        {students.length === 0 ? (
          <p className="text-sm text-gray-500">No active students in this class.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gender</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {students.map((s) => (
                  <tr key={s._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {s.firstName} {s.lastName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
                      {s.gender.toLowerCase()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => router.push(`/dashboard/students/${s._id}`)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
