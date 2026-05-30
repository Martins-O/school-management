'use client';

import { useRouter } from 'next/navigation';

export default function FinanceHubPage() {
  const router = useRouter();

  const links = [
    {
      title: 'Fee Structures',
      description: 'Define tuition and other fee items',
      href: '/dashboard/finance/structures',
    },
    {
      title: 'Invoices',
      description: 'Generate and view fee invoices',
      href: '/dashboard/finance/invoices',
    },
    {
      title: 'Outstanding Balances',
      description: 'View unpaid and partially paid fees by student',
      href: '/dashboard/finance/outstanding',
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Finance Management</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {links.map((link) => (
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
