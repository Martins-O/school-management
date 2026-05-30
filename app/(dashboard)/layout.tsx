import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth/authOptions';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/auth/login');
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="w-64 border-r border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          {session.user.firstName} {session.user.lastName}
        </h2>
        <p className="text-sm text-gray-500 capitalize">{session.user.role.toLowerCase()}</p>
        <nav className="mt-8 space-y-2">
          <a
            href="/dashboard"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Dashboard
          </a>
          <a
            href="/dashboard/students"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Students
          </a>
          <a
            href="/dashboard/classes"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Classes
          </a>
          <a
            href="/dashboard/attendance"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Attendance
          </a>
          <a
            href="/dashboard/academic"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Academic
          </a>
          <a
            href="/dashboard/report-cards"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Report Cards
          </a>
          <a
            href="/dashboard/staff"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Staff
          </a>
          <a
            href="/dashboard/finance"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Finance
          </a>
          <a
            href="/dashboard/settings"
            className="block rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
          >
            Settings
          </a>
        </nav>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
