'use client';

import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

export default function AcademicHubPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  const links = [
    {
      title: 'Subjects',
      description: 'Manage subjects offered at your school',
      href: '/dashboard/academic/subjects',
      adminOnly: true,
    },
    {
      title: 'Timetable',
      description: 'View and manage class timetables',
      href: '/dashboard/academic/timetable',
      adminOnly: false,
    },
    {
      title: 'Grades',
      description: 'Enter and view student grades',
      href: '/dashboard/academic/grades',
      adminOnly: false,
    },
  ];

  const visible = links.filter((l) => !l.adminOnly || isAdmin);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Academic Management</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {visible.map((link) => (
          <button
            key={link.title}
            onClick={() => router.push(link.href)}
            className="rounded-lg border border-gray-200 bg-white p-6 text-left hover:shadow-md transition-shadow"
          >
            <h2 className="text-lg font-semibold text-gray-900">{link.title}</h2>
            <p className="mt-1 text-sm text-gray-500">{link.description}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
